import type { Letter, Target } from './career';
import type { Resume } from './resume';

const de = (name: string) => (/^[aeiouyhàâéèêëîïôùû]/i.test(name) ? `d'${name}` : `de ${name}`);

/**
 * A first version of the letter, made only of facts chosen for this target.
 * What only the user knows is left between square brackets.
 */
export function draftLetter(resume: Resume, target: Target): Letter {
  const title = target.title.trim();
  const company = target.company.trim();
  const isAd = target.kind === 'ad';
  const latest = resume.work?.[0];
  const highlights = (resume.work ?? []).flatMap((item) => item.highlights ?? []).slice(0, 3);
  const skills = (resume.skills ?? []).flatMap((item) => item.keywords ?? []).slice(0, 5);
  const post = title ? `le poste ${de(title)}` : 'un poste au sein de votre équipe';

  const latestJob = latest && [
    latest.position && `en tant que ${latest.position}`,
    latest.name && `chez ${latest.name}`,
  ].filter(Boolean).join(' ');

  const paragraphs = [
    'Madame, Monsieur,',
    isAd
      ? `Votre annonce pour ${post}${company ? ` chez ${company}` : ''} a retenu mon attention. [Ce qui vous attire dans cette entreprise ou cette mission.]`
      : `Je vous propose ma candidature pour ${post}${company ? ` chez ${company}` : ''}. [Pourquoi vous écrivez à cette entreprise.]`,
    [
      latestJob && (latest.endDate ? `Ma dernière expérience s'est déroulée ${latestJob}.` : `Je travaille actuellement ${latestJob}.`),
      highlights.length > 0 && `Parmi mes réalisations :\n${highlights.map((item) => `- ${item}`).join('\n')}`,
    ].filter(Boolean).join(' '),
    skills.length > 0 && `Je peux mettre à votre service ces compétences : ${skills.join(', ')}. [Le lien avec un besoin précis de l'entreprise.]`,
    "Je me tiens à votre disposition pour vous présenter mon parcours lors d'un entretien.",
    "Je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées.",
  ];
  return {
    recipient: target.letter.recipient || company,
    subject: `Candidature ${title ? `au poste ${de(title)}` : 'spontanée'}`,
    body: paragraphs.filter(Boolean).join('\n\n'),
  };
}

/** The parts between square brackets that are still to be written. */
export const remainingBlanks = (body: string) => body.match(/\[[^\]\n]+\]/g)?.length ?? 0;
