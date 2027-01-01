import { type Mission, stages } from './journey';
import { situations } from './situations';

/** Steps that depend on the person, never on an employer's answer. */
export const actionKinds = {
  candidature: { label: 'Candidature envoyée', points: 15 },
  relance: { label: 'Relance', points: 10 },
  contact: { label: 'Contact ou rencontre', points: 10 },
  entretien: { label: 'Entretien passé', points: 30 },
  formation: { label: 'Apprentissage', points: 10 },
  demarche: { label: 'Autre démarche', points: 5 },
} as const;
export type ActionKind = keyof typeof actionKinds;

export interface Action {
  id: string;
  kind: ActionKind;
  date: string;
  note: string;
  /** For a follow-up: the application it is about. */
  about: string;
}

export const criteria = {
  court: 'Ma réponse tenait en deux minutes',
  exemple: "J'ai donné un exemple précis",
  role: "J'ai dit ce que j'ai fait, moi",
  lien: "J'ai fait le lien avec le poste",
  voix: 'Ma voix était posée et mon regard levé',
} as const;
export type Criterion = keyof typeof criteria;
/** 0: to work on, 1: getting there, 2: comfortable. */
export type Rating = 0 | 1 | 2;

/** What is written for an answer. Stories use the four steps, other questions `text`. */
export interface Draft {
  text: string;
  situation: string;
  task: string;
  action: string;
  result: string;
}

export const emptyDraft = (): Draft => ({ text: '', situation: '', task: '', action: '', result: '' });

export interface Answer extends Draft {
  id: string;
  questionId: string;
  date: string;
  ratings: Partial<Record<Criterion, Rating>>;
}

export interface CoachingState {
  version: 1;
  goal: { text: string; deadline: string; weekly: number };
  /** Missions ticked by hand, with the date. */
  missions: Record<string, string>;
  actions: Action[];
  answers: Answer[];
  /** Answers being written, by question. */
  drafts: Record<string, Draft>;
  /** Dates of complete simulations. */
  simulations: string[];
  strengths: Record<string, { level: Rating; proof: string }>;
  wins: { id: string; date: string; text: string }[];
  situations: Record<string, { choice: number; date: string }>;
}

export const emptyState = (): CoachingState => ({
  version: 1,
  goal: { text: '', deadline: '', weekly: 3 },
  missions: {},
  actions: [],
  answers: [],
  drafts: {},
  simulations: [],
  strengths: {},
  wins: [],
  situations: {},
});

type Raw = Record<string, unknown>;
const isObject = (value: unknown): value is Raw => typeof value === 'object' && value !== null && !Array.isArray(value);
const object = (value: unknown): Raw => (isObject(value) ? value : {});
const list = (value: unknown): Raw[] => (Array.isArray(value) ? value.filter(isObject) : []);
const text = (value: unknown) => (typeof value === 'string' ? value : '');
const rating = (value: unknown): Rating => (value === 1 || value === 2 ? value : 0);

export function isDay(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}

const entries = <T>(value: unknown, read: (item: unknown) => T | undefined): Record<string, T> =>
  Object.fromEntries(Object.entries(object(value)).flatMap(([key, item]) => {
    const result = read(item);
    return result === undefined ? [] : [[key, result]];
  }));

const readDraft = (item: Raw): Draft => ({
  text: text(item.text),
  situation: text(item.situation),
  task: text(item.task),
  action: text(item.action),
  result: text(item.result),
});

/** Turns stored data of any shape into a valid state, dropping only what cannot be read. */
export function readState(value: unknown): CoachingState {
  const source = object(value);
  const goal = object(source.goal);
  const weekly = Number(goal.weekly);
  return {
    version: 1,
    goal: {
      text: text(goal.text),
      deadline: isDay(goal.deadline) ? goal.deadline : '',
      weekly: Number.isInteger(weekly) && weekly >= 1 && weekly <= 20 ? weekly : 3,
    },
    missions: entries(source.missions, (date) => (isDay(date) ? date : undefined)),
    actions: list(source.actions).flatMap((item) =>
      isDay(item.date) && Object.hasOwn(actionKinds, text(item.kind))
        ? [{ id: text(item.id) || newId(), kind: item.kind as ActionKind, date: item.date, note: text(item.note), about: text(item.about) }]
        : []),
    answers: list(source.answers).flatMap((item) =>
      isDay(item.date) && text(item.questionId)
        ? [{
            id: text(item.id) || newId(),
            questionId: text(item.questionId),
            date: item.date,
            ...readDraft(item),
            ratings: Object.fromEntries(
              Object.entries(object(item.ratings))
                .filter(([key]) => Object.hasOwn(criteria, key))
                .map(([key, level]) => [key, rating(level)]),
            ),
          }]
        : []),
    drafts: entries(source.drafts, (item) => (isObject(item) ? readDraft(item) : undefined)),
    simulations: Array.isArray(source.simulations) ? source.simulations.filter(isDay) : [],
    strengths: entries(source.strengths, (item) =>
      isObject(item) ? { level: rating(item.level), proof: text(item.proof) } : undefined),
    wins: list(source.wins).flatMap((item) =>
      isDay(item.date) && text(item.text) ? [{ id: text(item.id) || newId(), date: item.date, text: text(item.text) }] : []),
    situations: entries(source.situations, (item) =>
      isObject(item) && isDay(item.date) && Number.isInteger(item.choice)
        ? { choice: item.choice as number, date: item.date }
        : undefined),
  };
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

/** Local calendar day, as YYYY-MM-DD. */
export function toDay(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDays(day: string, count: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

/** The Monday of the week of `day`. */
export function weekOf(day: string): string {
  return addDays(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));
}

export const isDone = (state: CoachingState, mission: Mission) =>
  mission.achieved ? mission.achieved(state) : Object.hasOwn(state.missions, mission.id);

/** Logged steps that earn points each day: enough for a full day, not worth padding. */
export const REWARDED_ACTIONS_PER_DAY = 5;
const FIRST_ANSWER = 15;
const REPEATED_ANSWER = 5;
const REWARDED_REPEATS = 3;
const SITUATION = 10;
const WIN = 5;

/** Always computed from what was done, so points and content cannot disagree. */
export function pointsOf(state: CoachingState): number {
  let points = 0;
  for (const stage of stages) {
    for (const mission of stage.missions) if (isDone(state, mission)) points += mission.points;
  }

  const byDay = new Map<string, number[]>();
  for (const action of state.actions) {
    byDay.set(action.date, [...(byDay.get(action.date) ?? []), actionKinds[action.kind].points]);
  }
  for (const day of byDay.values()) {
    // The best ones count, whatever the order they were logged in.
    points += day.sort((a, b) => b - a).slice(0, REWARDED_ACTIONS_PER_DAY).reduce((sum, value) => sum + value, 0);
  }

  const byQuestion = new Map<string, number>();
  for (const answer of state.answers) byQuestion.set(answer.questionId, (byQuestion.get(answer.questionId) ?? 0) + 1);
  for (const count of byQuestion.values()) points += FIRST_ANSWER + Math.min(count - 1, REWARDED_REPEATS) * REPEATED_ANSWER;

  points += Object.keys(state.situations).length * SITUATION;
  points += new Set(state.wins.map((win) => win.date)).size * WIN;
  return points;
}

export const levels = [
  { from: 0, name: 'Au départ' },
  { from: 60, name: 'En route' },
  { from: 180, name: 'Bon rythme' },
  { from: 350, name: 'Cap tenu' },
  { from: 600, name: 'Terre en vue' },
  { from: 900, name: 'À bon port' },
];

export function levelOf(points: number) {
  const index = levels.filter((level) => points >= level.from).length - 1;
  return { number: index + 1, name: levels[index].name, from: levels[index].from, next: levels[index + 1] };
}

/** Steps taken during the week of `day`: logged steps, answers, missions ticked and situations. */
export function stepsInWeek(state: CoachingState, day: string): number {
  const week = weekOf(day);
  return stepDates(state).filter((date) => weekOf(date) === week).length;
}

const stepDates = (state: CoachingState): string[] => [
  ...state.actions.map((action) => action.date),
  ...state.answers.map((answer) => answer.date),
  ...Object.values(state.missions),
  ...Object.values(state.situations).map((situation) => situation.date),
];

/** Days with at least one step. They add up and are never reset by a break. */
export const activeDays = (state: CoachingState) => new Set(stepDates(state)).size;

export interface Badge {
  id: string;
  name: string;
  how: string;
  earned: (state: CoachingState) => boolean;
}

const stageDone = (id: string) => (state: CoachingState) =>
  stages.find((stage) => stage.id === id)!.missions.every((mission) => isDone(state, mission));

export const badges: Badge[] = [
  { id: 'depart', name: 'Premier pas', how: 'Faire une première démarche', earned: (state) => activeDays(state) >= 1 },
  { id: 'cap', name: 'Cap fixé', how: 'Fixer un objectif et sa date', earned: (state) => Boolean(state.goal.text.trim() && state.goal.deadline) },
  { id: 'boussole', name: 'Boussole', how: "Finir l'étape « Faire le point »", earned: stageDone('bilan') },
  { id: 'preuves', name: 'Preuves à l\'appui', how: 'Illustrer six savoir-être par un moment vécu', earned: (state) => Object.values(state.strengths).filter((item) => item.proof.trim()).length >= 6 },
  { id: 'liens', name: 'Tisseur de liens', how: 'Noter cinq contacts ou rencontres', earned: (state) => state.actions.filter((action) => action.kind === 'contact').length >= 5 },
  { id: 'fidele', name: 'Fidèle au poste', how: 'Avancer dix jours, à la suite ou non', earned: (state) => activeDays(state) >= 10 },
  { id: 'voix', name: 'Voix assurée', how: "S'entraîner à dix questions différentes", earned: (state) => new Set(state.answers.map((answer) => answer.questionId)).size >= 10 },
  { id: 'progres', name: 'En progrès', how: "Reprendre une réponse et s'y sentir plus à l'aise", earned: hasImproved },
  { id: 'fierte', name: 'Belle collection', how: 'Noter sept réussites dans le carnet', earned: (state) => state.wins.length >= 7 },
  { id: 'equipage', name: 'Bon équipage', how: 'Jouer toutes les situations de travail', earned: (state) => situations.every((item) => Object.hasOwn(state.situations, item.id)) },
];

const comfort = (answer: Answer) => Object.values(answer.ratings).reduce<number>((sum, value) => sum + value, 0);

function hasImproved(state: CoachingState): boolean {
  const first = new Map<string, number>();
  for (const answer of state.answers) {
    const before = first.get(answer.questionId);
    if (before === undefined) first.set(answer.questionId, comfort(answer));
    else if (comfort(answer) > before) return true;
  }
  return false;
}

export const FOLLOW_UP_AFTER_DAYS = 7;

/** Applications sent a week ago or more, with no follow-up yet and no interview noted about them. */
export function toFollowUp(state: CoachingState, today: string): Action[] {
  const handled = new Set(state.actions.map((action) => action.about).filter(Boolean));
  const limit = addDays(today, -FOLLOW_UP_AFTER_DAYS);
  // After two months, a reminder would only be a reproach.
  const oldest = addDays(today, -60);
  return state.actions.filter((action) =>
    action.kind === 'candidature' && action.date <= limit && action.date >= oldest && !handled.has(action.id));
}

/** The first missions left, in the order of the journey, at most one per stage. */
export function nextMissions(state: CoachingState, count: number): Mission[] {
  return stages
    .flatMap((stage) => stage.missions.filter((mission) => !isDone(state, mission)).slice(0, 1))
    .slice(0, count);
}
