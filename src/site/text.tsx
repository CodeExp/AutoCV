import type { ReactNode } from 'react';
import { webUrl } from '../resume';

export const shortUrl = (text: string) => text.trim().replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');

export const slug = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);

/** "2022-03" becomes "mars 2022". A text that is not an ISO date is kept as typed. */
export function formatDate(text: string | undefined, language: string): string {
  const value = (text ?? '').trim();
  const match = /^(\d{4})(?:-(\d{2}))?(?:-\d{2})?$/.exec(value);
  if (!match) return value;
  if (!match[2]) return match[1];
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1));
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(language, { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(date);
}

const INLINE = /\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

function inline(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let end = 0;
  for (const match of text.matchAll(INLINE)) {
    const [whole, strong, emphasis, label, address] = match;
    parts.push(text.slice(end, match.index));
    end = match.index + whole.length;
    const url = address && webUrl(address);
    if (strong) parts.push(<strong key={match.index}>{strong}</strong>);
    else if (emphasis) parts.push(<em key={match.index}>{emphasis}</em>);
    else parts.push(url ? <a key={match.index} href={url}>{label}</a> : label);
  }
  return [...parts, text.slice(end)];
}

/** Paragraphs, lists, subtitles, bold, italic and links. HTML in the text is shown, never run. */
export function Markdown({ text }: { text: string }) {
  const blocks = text.replace(/\r\n?/g, '\n').split(/\n\s*\n/).map((block) => block.trim()).filter(Boolean);
  return (
    <>
      {blocks.map((block, index) => {
        const lines = block.split('\n').map((line) => line.trim());
        if (lines.every((line) => /^[-*] /.test(line))) {
          return <ul key={index}>{lines.map((line, item) => <li key={item}>{inline(line.slice(2))}</li>)}</ul>;
        }
        const title = /^#{1,6} (.+)$/.exec(block);
        if (title) return <h3 key={index}>{inline(title[1])}</h3>;
        return (
          <p key={index}>
            {lines.map((line, item) => <span key={item}>{item > 0 && <br />}{inline(line)}</span>)}
          </p>
        );
      })}
    </>
  );
}
