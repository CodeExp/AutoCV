import type { ThemeTokens } from '../theme';

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Contrast ratio of two #rrggbb colours, from 1 to 21. */
export function contrast(a: string, b: string): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

/** Applies the user's own colour, with text on top of it that stays readable. */
export function withAccent(tokens: ThemeTokens, accent: string): ThemeTokens {
  if (!/^#[0-9a-f]{6}$/i.test(accent)) return tokens;
  const accentInk = contrast(accent, '#ffffff') >= contrast(accent, '#000000') ? '#ffffff' : '#000000';
  return { ...tokens, accent, accentInk };
}

/** The accent as a text colour, or the ink when it would be too pale to read on the page. */
export function accentText({ accent, ink, paper, surface }: ThemeTokens): string {
  const isHex = [accent, paper, surface].every((color) => /^#[0-9a-f]{6}$/i.test(color));
  return isHex && [paper, surface].every((color) => contrast(accent, color) >= 4.5) ? accent : ink;
}
