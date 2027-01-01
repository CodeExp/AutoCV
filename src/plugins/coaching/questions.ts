import type { Resume } from '../../resume';
import type { PluginTarget } from '../api';
import type { Answer, CoachingState, Draft } from './state';
import { strengths } from './strengths';

export const questionKinds = {
  ouverture: 'Se présenter',
  experience: 'Raconter une expérience',
  motivation: 'Dire sa motivation',
  delicate: 'Répondre à une question délicate',
  cloture: 'Conclure',
} as const;
export type QuestionKind = keyof typeof questionKinds;

export interface Question {
  id: string;
  kind: QuestionKind;
  text: string;
  /** What the recruiter wants to know. */
  behind: string;
  tip: string;
  /** Asks for a story, told in four steps. */
  story?: boolean;
}

export const baseQuestions: Question[] = [
  {
    id: 'presentation', kind: 'ouverture', text: 'Pouvez-vous vous présenter ?',
    behind: "Votre capacité à aller à l'essentiel, et ce que vous choisissez de mettre en avant.",
    tip: 'Trois temps : ce que vous faites, une expérience qui le montre, ce que vous cherchez maintenant. Pas besoin de raconter tout le CV.',
  },
  {
    id: 'parcours', kind: 'ouverture', text: "Qu'est-ce qui relie les étapes de votre parcours ?",
    behind: 'La logique de vos choix, même quand le chemin a fait des détours.',
    tip: 'Cherchez un fil : un goût, une compétence, un type de public. Un changement de voie peut se dire comme un choix.',
  },
  {
    id: 'reussite', kind: 'experience', story: true, text: 'De quelle réalisation êtes-vous fier ou fière ?',
    behind: 'Ce que vous considérez comme du bon travail, et votre part dans un résultat.',
    tip: 'Une réussite modeste et précise vaut mieux qu\'une grande réussite floue. Elle peut venir du bénévolat ou des études.',
  },
  {
    id: 'difficulte', kind: 'experience', story: true, text: 'Racontez-moi une difficulté que vous avez surmontée.',
    behind: 'Votre façon de réagir quand rien ne se passe comme prévu.',
    tip: 'Passez vite sur le problème et prenez votre temps sur ce que vous avez essayé.',
  },
  {
    id: 'equipe', kind: 'experience', story: true, text: "Parlez-moi d'un travail mené en équipe.",
    behind: 'Votre place dans un groupe, et votre manière de parler des autres.',
    tip: "Dites ce que l'équipe a fait, puis précisément ce que vous avez fait, vous.",
  },
  {
    id: 'desaccord', kind: 'experience', story: true, text: 'Avez-vous déjà été en désaccord avec un ou une collègue ?',
    behind: "Votre capacité à en parler sans régler de comptes.",
    tip: "Choisissez un désaccord sur le travail, pas sur la personne, et racontez comment vous en êtes sortis.",
  },
  {
    id: 'erreur', kind: 'experience', story: true, text: "Parlez-moi d'une erreur que vous avez faite.",
    behind: 'Votre honnêteté, et ce que vous avez changé ensuite.',
    tip: "Une vraie erreur, sans gravité extrême, et l'habitude que vous avez prise depuis.",
  },
  {
    id: 'apprendre', kind: 'experience', story: true, text: 'Racontez une chose que vous avez dû apprendre rapidement.',
    behind: 'Le temps qu\'il vous faudra pour prendre vos marques.',
    tip: 'Expliquez votre méthode : à qui vous avez demandé, comment vous vous êtes exercé, quand vous avez su faire seul ou seule.',
  },
  {
    id: 'pourquoi', kind: 'motivation', text: 'Pourquoi ce poste vous intéresse-t-il ?',
    behind: "Si vous avez compris le poste, et si vous y resterez.",
    tip: "Reliez une mission de l'annonce à quelque chose que vous aimez faire ou voulez apprendre.",
  },
  {
    id: 'vous', kind: 'motivation', text: 'Pourquoi devrions-nous vous choisir ?',
    behind: 'Ce que vous apportez, dit simplement et sans vous comparer aux autres.',
    tip: 'Deux besoins du poste, et pour chacun un fait qui montre que vous savez y répondre.',
  },
  {
    id: 'avenir', kind: 'motivation', text: 'Où vous voyez-vous dans quelques années ?',
    behind: "Si votre projet et ce poste vont dans le même sens.",
    tip: "Parlez de ce que vous voulez savoir faire plutôt que d'un titre.",
  },
  {
    id: 'defaut', kind: 'delicate', text: 'Quel est votre principal point faible ?',
    behind: 'Votre lucidité, et ce que vous en faites.',
    tip: "Un vrai point faible qui n'empêche pas de tenir le poste, et ce que vous avez mis en place pour le compenser. Évitez « je suis trop perfectionniste ».",
  },
  {
    id: 'trou', kind: 'delicate', text: "Qu'avez-vous fait pendant cette période sans emploi ?",
    behind: 'Votre situation actuelle et votre disponibilité.',
    tip: 'Une phrase suffit, sans détail privé : « J\'ai traversé une période personnelle, elle est terminée. » Puis revenez au poste.',
  },
  {
    id: 'depart', kind: 'delicate', text: 'Pourquoi avez-vous quitté votre dernier emploi ?',
    behind: 'Si la même chose risque de se reproduire ici.',
    tip: "Restez factuel et bref, sans critiquer l'ancien employeur, puis dites ce que vous cherchez désormais.",
  },
  {
    id: 'deplacee', kind: 'delicate', text: 'Vous comptez avoir des enfants bientôt ?',
    behind: "Rien qui concerne le poste. En France, une question posée à l'embauche doit servir à évaluer votre capacité à occuper l'emploi : famille, grossesse, santé, religion ou opinions n'ont pas à être abordées.",
    tip: 'Vous pouvez ne pas répondre et ramener au travail : « Si votre question porte sur ma disponibilité, les horaires du poste me conviennent. »',
  },
  {
    id: 'salaire', kind: 'cloture', text: 'Quelles sont vos prétentions salariales ?',
    behind: "Si votre attente entre dans le budget prévu.",
    tip: 'Regardez avant ce qui se pratique pour ce métier dans votre région, puis donnez une fourchette en brut annuel dont le bas vous convient déjà.',
  },
  {
    id: 'vosquestions', kind: 'cloture', text: 'Avez-vous des questions ?',
    behind: 'Votre intérêt réel pour le poste.',
    tip: "Deux ou trois questions prêtes : une journée ordinaire, ce qu'on attend de vous dans les trois premiers mois, la suite du recrutement.",
  },
];

interface Experience { id: string; role: string; company: string; achievements: string[] }

/** Jobs first, then volunteering, which counts just as much for a first job. */
const experiencesOf = (resume: Resume): Experience[] => [
  ...(resume.work ?? []).map((item) => ({ ...item, company: item.name })),
  ...(resume.volunteer ?? []).map((item) => ({ ...item, company: item.organization })),
]
  .filter((item) => item.position || item.company)
  .map((item) => ({
    id: `experience:${item.custom.autocv.id}`,
    role: item.position ?? '',
    company: item.company ?? '',
    achievements: item.highlights ?? [],
  }));

/** Adds questions about the person's own experiences and targets. */
export function buildQuestions(resume: Resume, targets: Pick<PluginTarget, 'company'>[]): Question[] {
  const companies = [...new Set(targets.map((target) => target.company.trim()).filter(Boolean))];
  return [
    ...baseQuestions,
    ...experiencesOf(resume).slice(0, 4).map(({ id, role, company, achievements }): Question => ({
      id, kind: 'experience', story: true,
      text: role && company
        ? `Sur votre CV, je lis « ${role} » chez ${company}. Racontez-moi un moment marquant de ce poste.`
        : `Sur votre CV, je lis « ${role || company} ». Racontez-moi un moment marquant de cette expérience.`,
      behind: 'Ce que vous avez vraiment fait, derrière la ligne du CV.',
      tip: achievements.length
        ? 'Appuyez-vous sur une réalisation de votre parcours, rappelée ci-dessous.'
        : 'Choisissez un seul moment, puis ajoutez-le à votre parcours : cette expérience n\'a pas encore de réalisation.',
    })),
    ...companies.slice(0, 4).map((company): Question => ({
      id: `entreprise:${company}`, kind: 'motivation',
      text: `Que savez-vous de ${company}, et pourquoi nous rejoindre ?`,
      behind: 'Si vous vous êtes renseigné, et si votre intérêt dépasse cette seule annonce.',
      tip: "Deux faits précis sur l'entreprise, puis le lien avec ce que vous savez ou voulez faire.",
    })),
  ];
}

/** What the person already wrote that can feed the answer: achievements, or proofs of strengths. */
export function remindersFor(question: Question, resume: Resume, state: CoachingState): string[] {
  if (question.id.startsWith('experience:')) {
    return experiencesOf(resume).find((item) => item.id === question.id)?.achievements ?? [];
  }
  if (!question.story && question.id !== 'vous') return [];
  return strengths.flatMap(({ id, name }) => {
    const proof = state.strengths[id]?.proof.trim();
    return proof ? [`${name} : ${proof}`] : [];
  });
}

export const SIMULATION_KINDS: QuestionKind[] = ['ouverture', 'experience', 'motivation', 'delicate', 'cloture'];

/** One question of each kind, in interview order, starting with those practised least. */
export function drawSimulation(questions: Question[], answers: Answer[], random: () => number = Math.random): Question[] {
  const practised = (question: Question) => answers.filter((answer) => answer.questionId === question.id).length;
  return SIMULATION_KINDS.map((kind) => {
    const choices = questions.filter((question) => question.kind === kind);
    const least = Math.min(...choices.map(practised));
    const pool = choices.filter((question) => practised(question) === least);
    return pool[Math.floor(random() * pool.length)];
  });
}

export const answerText = (answer: Draft) =>
  [answer.situation, answer.task, answer.action, answer.result, answer.text].filter((part) => part.trim()).join('\n');

const words = (value: string) => value.split(/\s+/).filter(Boolean).length;
const count = (value: string, pattern: RegExp) => value.match(pattern)?.length ?? 0;

/** Plain observations on a written answer. They are clues to reread it, not a grade. */
export function reread(answer: Draft, story: boolean): string[] {
  const full = answerText(answer);
  const length = words(full);
  if (!length) return [];
  const notes: string[] = [];
  // About 150 words are spoken in a minute.
  if (length > 300) notes.push('À voix haute, cette réponse dépasserait deux minutes. Que pourriez-vous retirer ?');
  else if (length < 25) notes.push("La réponse est très courte. Un exemple précis l'aiderait.");
  if (story) {
    const i = count(full, /(?<![\p{L}])(je|j['’])/giu);
    const we = count(full, /(?<![\p{L}])(on|nous)(?![\p{L}])/giu);
    if (we > i) notes.push('Vous dites plus souvent « on » ou « nous » que « je ». Quelle était votre part ?');
    if (!answer.result.trim()) notes.push("Il manque la fin de l'histoire : qu'est-ce qui a changé grâce à vous ?");
    else if (!/\d/.test(answer.result)) notes.push('Le résultat est là. Un nombre, une durée ou un avis reçu le rendrait plus concret.');
  }
  if (count(full, /(?<![\p{L}])(un peu|peut-être|juste|j['’]essaie|j['’]essaye)(?![\p{L}])/giu) >= 2) {
    notes.push('Des mots comme « un peu » ou « juste » diminuent ce que vous dites. Essayez sans.');
  }
  return notes.length ? notes : ['Rien à signaler sur la forme. Dites-la maintenant à voix haute, sans lire.'];
}
