import type { View } from '../api';
import type { CoachingState } from './state';

export type Tab = 'today' | 'journey' | 'interview' | 'strengths' | 'work';

export interface Mission {
  id: string;
  title: string;
  /** What to do and why, in one or two sentences. */
  help: string;
  points: number;
  /** When present, the mission completes by itself from what was done in the coaching. */
  achieved?: (state: CoachingState) => boolean;
  /** Tab where the mission is carried out. */
  tab?: Tab;
  /** Screen of AutoCV where it is carried out. */
  view?: View['name'];
}

export interface Stage {
  id: string;
  title: string;
  intro: string;
  missions: Mission[];
}

const answered = (state: CoachingState, questionId: string) =>
  state.answers.some((answer) => answer.questionId === questionId);
const logged = (state: CoachingState, kind: string) => state.actions.filter((action) => action.kind === kind).length;
const answeredCount = (state: CoachingState) => new Set(state.answers.map((answer) => answer.questionId)).size;
const provenStrengths = (state: CoachingState) =>
  Object.values(state.strengths).filter((strength) => strength.proof.trim()).length;

/** Every stage is open from the start: someone may have an interview tomorrow. */
export const stages: Stage[] = [
  {
    id: 'bilan',
    title: 'Faire le point',
    intro: 'Savoir ce que vous cherchez et ce que vous apportez, avant de vous disperser.',
    missions: [
      {
        id: 'objectif', points: 20, tab: 'today', title: 'Fixer un objectif et une date',
        help: 'Un objectif précis se vérifie : « trois candidatures en restauration à Nantes avant le 15 » plutôt que « trouver du travail ».',
        achieved: (state) => Boolean(state.goal.text.trim() && state.goal.deadline),
      },
      {
        id: 'atouts', points: 20, tab: 'strengths', title: 'Trouver trois savoir-être et leurs preuves',
        help: "Une qualité seule ne convainc personne. Un moment vécu où elle a servi, si.",
        achieved: (state) => provenStrengths(state) >= 3,
      },
      {
        id: 'envies', points: 15, title: 'Noter ce qui compte pour vous dans un travail',
        help: 'Horaires, trajet, salaire, équipe, sens, autonomie : classez-les, puis repérez ceux sur lesquels vous ne céderez pas.',
      },
      {
        id: 'enquete', points: 25, title: 'Interroger une personne qui exerce le métier visé',
        help: "Demandez-lui à quoi ressemble une journée ordinaire, ce qui est difficile, et ce qu'elle conseillerait à quelqu'un qui débute.",
      },
      {
        id: 'freins', points: 15, title: 'Nommer un frein et la personne qui peut aider',
        help: "Transport, garde d'enfants, santé, papiers, ordinateur : une conseillère emploi, une assistante sociale ou une association connaît souvent une solution.",
      },
    ],
  },
  {
    id: 'outils',
    title: 'Préparer ses outils',
    intro: 'Un CV par type de poste, une présentation prête à dire et un profil en ligne à jour.',
    missions: [
      {
        id: 'carriere', points: 20, view: 'career', title: 'Compléter son parcours dans AutoCV',
        help: 'Tout y a sa place : petits boulots, stages, bénévolat. Vous choisirez ensuite quoi montrer pour chaque annonce.',
      },
      {
        id: 'resultats', points: 20, view: 'career', title: 'Ajouter un résultat à deux expériences',
        help: 'Un nombre, un délai, un avis de client, une habitude que vous avez laissée derrière vous : ce qui a changé grâce à vous.',
      },
      {
        id: 'presentation', points: 25, tab: 'interview', title: 'Préparer sa présentation en deux minutes',
        help: "Qui vous êtes, ce que vous savez faire, ce que vous cherchez. Elle sert en entretien, au téléphone et dans un salon.",
        achieved: (state) => answered(state, 'presentation'),
      },
      {
        id: 'relecture', points: 15, title: 'Faire relire son CV par quelqu\'un',
        help: 'Demandez-lui ce dont il ou elle se souvient après trente secondes. Si ce n\'est pas l\'essentiel, remontez l\'essentiel.',
      },
      {
        id: 'enligne', points: 15, title: 'Chercher son propre nom sur internet',
        help: 'Mettez à jour vos profils professionnels et réglez la confidentialité de ce qui doit rester privé.',
      },
    ],
  },
  {
    id: 'recherche',
    title: 'Se faire connaître',
    intro: 'Répondre aux annonces, et aussi aller vers celles et ceux qui ne publient pas encore.',
    missions: [
      {
        id: 'candidature', points: 20, tab: 'today', title: 'Envoyer une candidature adaptée',
        help: "Reprenez les mots de l'annonce quand ils sont vrais pour vous, puis notez l'envoi dans « Aujourd'hui ».",
        achieved: (state) => logged(state, 'candidature') >= 1,
      },
      {
        id: 'spontanee', points: 25, title: 'Écrire à une entreprise qui ne recrute pas',
        help: 'Dites pourquoi elle, ce que vous sauriez y faire, et proposez un échange court. Tous les postes ne font pas l\'objet d\'une annonce.',
      },
      {
        id: 'reseau', points: 20, tab: 'today', title: 'Parler de sa recherche à trois personnes',
        help: "Ne demandez pas un emploi, demandez un conseil ou un nom. C'est plus facile à dire et plus facile à donner.",
        achieved: (state) => logged(state, 'contact') >= 3,
      },
      {
        id: 'relance', points: 20, tab: 'today', title: 'Relancer une candidature sans réponse',
        help: 'Après une semaine environ, un message bref et aimable montre votre intérêt. Rappelez le poste et la date de votre envoi.',
        achieved: (state) => logged(state, 'relance') >= 1,
      },
      {
        id: 'regulier', points: 30, tab: 'today', title: "Noter dix démarches",
        help: 'La régularité dépend de vous, les réponses non. Dix démarches notées, quel que soit leur résultat.',
        achieved: (state) => state.actions.length >= 10,
      },
    ],
  },
  {
    id: 'entrainement',
    title: "S'entraîner à l'entretien",
    intro: "Dire ses réponses à voix haute avant le jour J, pour qu'elles viennent plus simplement.",
    missions: [
      {
        id: 'cinq', points: 30, tab: 'interview', title: 'Répondre à cinq questions différentes',
        help: 'Une ou deux par jour suffisent. Dites-les à voix haute, puis évaluez-vous.',
        achieved: (state) => answeredCount(state) >= 5,
      },
      {
        id: 'star', points: 25, tab: 'interview', title: 'Raconter une expérience en quatre temps',
        help: 'Situation, tâche, action, résultat : quatre repères pour raconter sans vous perdre.',
        achieved: (state) => state.answers.some((answer) =>
          [answer.situation, answer.task, answer.action, answer.result].every((part) => part.trim())),
      },
      {
        id: 'delicate', points: 25, tab: 'interview', title: 'Préparer une question délicate',
        help: 'Période sans emploi, départ difficile, point faible : une réponse courte et vraie, puis on revient au poste.',
        achieved: (state) => ['defaut', 'trou', 'depart', 'deplacee'].some((id) => answered(state, id)),
      },
      {
        id: 'simulation', points: 40, tab: 'interview', title: "Faire une simulation complète",
        help: "Cinq questions à la suite, comme dans un vrai entretien.",
        achieved: (state) => state.simulations.length >= 1,
      },
      {
        id: 'partenaire', points: 30, title: "S'entraîner avec une autre personne",
        help: 'Donnez-lui trois questions à poser, puis demandez un point fort et un seul point à travailler.',
      },
    ],
  },
  {
    id: 'entretien',
    title: "Réussir l'entretien",
    intro: "Se renseigner, arriver l'esprit tranquille, poser ses questions et donner suite.",
    missions: [
      {
        id: 'renseigner', points: 20, title: "Se renseigner sur l'entreprise",
        help: "Ce qu'elle fait, pour qui, et une actualité récente. Gardez deux faits qui vous ont vraiment intéressé.",
      },
      {
        id: 'questions', points: 20, tab: 'interview', title: 'Préparer ses propres questions',
        help: "L'entretien va dans les deux sens : demandez à quoi ressembleraient vos premières semaines.",
        achieved: (state) => answered(state, 'vosquestions'),
      },
      {
        id: 'logistique', points: 15, title: 'Préparer la veille : trajet, tenue, documents',
        help: "Une tenue confortable et adaptée au métier, le trajet vérifié, le CV imprimé. En visio, testez le son et la lumière.",
      },
      {
        id: 'passer', points: 40, tab: 'today', title: 'Passer un entretien',
        help: "Notez-le dans « Aujourd'hui », quel qu'en soit le résultat : y aller compte.",
        achieved: (state) => logged(state, 'entretien') >= 1,
      },
      {
        id: 'remercier', points: 20, title: 'Remercier et noter ce qu\'on retient',
        help: "Un court message le lendemain, et pour vous : ce qui a bien marché, et une réponse à retravailler.",
      },
    ],
  },
  {
    id: 'poste',
    title: 'Prendre son poste',
    intro: "Comprendre les usages, poser des questions et trouver sa place dans l'équipe.",
    missions: [
      {
        id: 'situations', points: 30, tab: 'work', title: 'Jouer cinq situations de travail',
        help: 'Une consigne floue, une erreur, un désaccord : essayez des réactions ici, sans conséquence.',
        achieved: (state) => Object.keys(state.situations).length >= 5,
      },
      {
        id: 'contrat', points: 20, title: 'Lire son contrat avant de le signer',
        help: "Poste, lieu, horaires, salaire, période d'essai, convention collective. Demandez du temps ou une explication si un point n'est pas clair.",
      },
      {
        id: 'prenoms', points: 15, title: 'Retenir les prénoms et les rôles de son équipe',
        help: 'Un petit plan des bureaux ou de l\'atelier, avec qui fait quoi, évite bien des hésitations.',
      },
      {
        id: 'point', points: 25, title: 'Demander un point après deux semaines',
        help: "« Qu'est-ce que je fais bien, et qu'est-ce que je devrais changer en premier ? » Mieux vaut le savoir tôt.",
      },
      {
        id: 'troismois', points: 30, view: 'career', title: 'Faire son bilan des trois premiers mois',
        help: "Ce que vous avez appris, ce que vous avez apporté, ce qu'il vous manque. Ajoutez-le aussi à votre parcours dans AutoCV.",
      },
    ],
  },
];
