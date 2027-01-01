import { describe, expect, it } from 'vitest';
import type { Resume } from '../../resume';
import { stages } from './journey';
import { baseQuestions, buildQuestions, drawSimulation, remindersFor, reread, SIMULATION_KINDS } from './questions';
import { situations } from './situations';
import {
  type Action, activeDays, addDays, type Answer, badges, type CoachingState, emptyDraft, emptyState, isDone, levelOf, levels,
  nextMissions, pointsOf, readState, stepsInWeek, toFollowUp, weekOf,
} from './state';
import { strengths } from './strengths';

const action = (fields: Partial<Action>): Action =>
  ({ id: 'a', kind: 'candidature', date: '2027-01-04', note: '', about: '', ...fields });
const answer = (fields: Partial<Answer>): Answer => ({
  id: 'r', questionId: 'parcours', date: '2027-01-04', ...emptyDraft(), ratings: {}, ...fields,
});
const state = (fields: Partial<CoachingState>): CoachingState => ({ ...emptyState(), ...fields });
const mission = (id: string) => stages.flatMap((stage) => stage.missions).find((item) => item.id === id)!;
const badge = (id: string) => badges.find((item) => item.id === id)!;

describe('stored data', () => {
  it('survives a round trip', () => {
    const full = state({
      goal: { text: 'Trois candidatures', deadline: '2027-01-15', weekly: 4 },
      missions: { envies: '2027-01-04' },
      actions: [action({})],
      answers: [answer({ text: 'Oui', ratings: { court: 2 } })],
      drafts: { equipe: { ...emptyDraft(), situation: 'Un samedi' } },
      simulations: ['2027-01-04'],
      strengths: { ecoute: { level: 1, proof: 'Un client' } },
      wins: [{ id: 'w', date: '2027-01-04', text: 'Un appel' }],
      situations: { erreur: { choice: 0, date: '2027-01-04' } },
    });
    expect(readState(JSON.parse(JSON.stringify(full)))).toEqual(full);
  });

  it('is repaired when damaged', () => {
    for (const value of [null, 'x', 3, [], { actions: 'x', goal: 4 }]) expect(readState(value)).toEqual(emptyState());
    const repaired = readState({
      goal: { text: 'But', deadline: '2027-02-30', weekly: -2 },
      actions: [action({}), action({ kind: 'toString' as never }), action({ date: 'hier' }), null],
      answers: [answer({ ratings: { court: 9, inconnu: 2 } as never })],
    });
    expect(repaired.goal).toEqual({ text: 'But', deadline: '', weekly: 3 });
    expect(repaired.actions).toEqual([action({})]);
    expect(repaired.answers[0].ratings).toEqual({ court: 0 });
  });
});

describe('dates', () => {
  it('starts weeks on Monday, across years', () => {
    expect(weekOf('2027-01-03')).toBe('2026-12-28');
    expect(weekOf('2027-01-04')).toBe('2027-01-04');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('counts the steps of the current week only', () => {
    const value = state({ actions: [action({ date: '2027-01-03' }), action({ date: '2027-01-04' }), action({ date: '2027-01-10' })] });
    expect(stepsInWeek(value, '2027-01-06')).toBe(2);
    expect(activeDays(value)).toBe(3);
  });
});

describe('points', () => {
  it('starts at zero and at the first level', () => {
    expect(pointsOf(emptyState())).toBe(0);
    expect(levelOf(0)).toMatchObject({ number: 1, next: levels[1] });
    expect(levelOf(levels.at(-1)!.from + 1)).toMatchObject({ number: levels.length, next: undefined });
  });

  it('gains nothing from padding a day, whatever the order', () => {
    const contacts = Array.from({ length: 5 }, (_, index) => action({ id: `c${index}`, kind: 'demarche' }));
    const interview = action({ id: 'e', kind: 'entretien' });
    const many = pointsOf(state({ actions: [...contacts, interview] }));
    expect(many).toBe(pointsOf(state({ actions: [interview, ...contacts] })));
    expect(many).toBe(pointsOf(state({ actions: [interview, ...contacts.slice(1)] })));
  });

  it('rewards the first answers to a question more than repeats, then stops', () => {
    const times = (count: number) => pointsOf(state({ answers: Array.from({ length: count }, (_, index) => answer({ id: `${index}` })) }));
    expect([times(1), times(2), times(4), times(9)]).toEqual([15, 20, 30, 30]);
  });

  it('lets every level be reached', () => {
    const best = stages.flatMap((stage) => stage.missions).reduce((sum, item) => sum + item.points, 0);
    expect(best + situations.length * 10 + baseQuestions.length * 15).toBeGreaterThan(levels.at(-1)!.from);
  });
});

describe('missions', () => {
  it('complete by themselves or by hand', () => {
    expect(isDone(emptyState(), mission('candidature'))).toBe(false);
    expect(isDone(state({ actions: [action({})] }), mission('candidature'))).toBe(true);
    expect(isDone(state({ missions: { envies: '2027-01-04' } }), mission('envies'))).toBe(true);
    // Ticking does not replace doing.
    expect(isDone(state({ missions: { candidature: '2027-01-04' } }), mission('candidature'))).toBe(false);
  });

  it('suggest one mission from each stage', () => {
    expect(nextMissions(emptyState(), 3).map((item) => item.id)).toEqual(['objectif', 'carriere', 'candidature']);
  });

  it('refer to questions that exist', () => {
    for (const id of ['presentation', 'vosquestions', 'defaut', 'trou', 'depart', 'deplacee']) {
      expect(baseQuestions.some((question) => question.id === id)).toBe(true);
    }
  });
});

describe('badges', () => {
  it('are all locked at the start', () => {
    expect(badges.filter((item) => item.earned(emptyState()))).toEqual([]);
  });

  it('reward progress on a question already practised', () => {
    const before = answer({ ratings: { court: 1 } });
    expect(badge('progres').earned(state({ answers: [before, answer({ ratings: { court: 1 } })] }))).toBe(false);
    expect(badge('progres').earned(state({ answers: [before, answer({ ratings: { court: 2 } })] }))).toBe(true);
    expect(badge('progres').earned(state({ answers: [before, answer({ questionId: 'erreur', ratings: { court: 2 } })] }))).toBe(false);
  });
});

it('reminds of an application after a week, once, and not forever', () => {
  const sent = action({ id: 'sent' });
  const ids = (actions: Action[], today: string) => toFollowUp(state({ actions }), today).map((item) => item.id);
  expect(ids([sent], '2027-01-10')).toEqual([]);
  expect(ids([sent], '2027-01-11')).toEqual(['sent']);
  expect(ids([sent, action({ id: 'b', kind: 'relance', date: '2027-01-11', about: 'sent' })], '2027-01-12')).toEqual([]);
  expect(ids([sent], '2027-04-01')).toEqual([]);
});

describe('interview questions', () => {
  const resume = {
    basics: {},
    work: [{ position: 'Serveuse', name: 'Le Phare', highlights: ['60 couverts par service'], custom: { autocv: { id: 'w1' } } }],
    volunteer: [{ organization: 'Les Restos', custom: { autocv: { id: 'v1' } } }],
  } as unknown as Resume;

  it('use the career and the targets', () => {
    const own = buildQuestions(resume, [{ company: 'Lumen' }, { company: 'Lumen ' }, { company: '' }]).slice(baseQuestions.length);
    expect(own.map((question) => question.id)).toEqual(['experience:w1', 'experience:v1', 'entreprise:Lumen']);
    expect(own[0].text).toContain('« Serveuse » chez Le Phare');
    expect(own[1].text).toContain('« Les Restos »');
    expect(remindersFor(own[0], resume, emptyState())).toEqual(['60 couverts par service']);
    expect(remindersFor(own[1], resume, emptyState())).toEqual([]);
  });

  it('work without any career', () => {
    expect(buildQuestions({ basics: {} } as Resume, [])).toEqual(baseQuestions);
  });

  it('remind of proven strengths when telling a story', () => {
    const value = state({ strengths: { ecoute: { level: 2, proof: 'Un client perdu' }, calme: { level: 1, proof: ' ' } } });
    const find = (id: string) => baseQuestions.find((question) => question.id === id)!;
    expect(remindersFor(find('equipe'), resume, value)).toEqual(['Écoute : Un client perdu']);
    expect(remindersFor(find('salaire'), resume, value)).toEqual([]);
  });

  it('make a simulation of one question of each kind, least practised first', () => {
    const drawn = drawSimulation(baseQuestions, [answer({ questionId: 'presentation' })], () => 0.999);
    expect(drawn.map((question) => question.kind)).toEqual(SIMULATION_KINDS);
    expect(drawn[0].id).toBe('parcours');
  });
});

describe('rereading', () => {
  const story = (fields: Partial<Answer>) => reread(answer({ situation: 'Un samedi soir, la salle était pleine et il manquait deux personnes en cuisine comme au service.', ...fields }), true).join(' ');

  it('says nothing about an empty answer', () => expect(reread(answer({}), true)).toEqual([]));
  it('asks for the end of a story', () => expect(story({})).toContain('fin de l\'histoire'));
  it('notices a result without a figure', () => {
    expect(story({ result: 'Les clients étaient contents.' })).toContain('Un nombre');
    expect(story({ result: 'Servi 60 couverts.' })).not.toContain('Un nombre');
  });
  it('notices a story told only as a group, without reading inside words', () => {
    expect(story({ action: 'On a tout réorganisé et nous avons tenu.' })).toContain('votre part');
    expect(story({ action: "J'ai réorganisé la salle, on a tenu. Le bon son du salon." })).not.toContain('votre part');
  });
});

it('has unique identifiers and at least one advised reaction per situation', () => {
  for (const items of [stages.flatMap((stage) => stage.missions), baseQuestions, situations, strengths, badges]) {
    expect(new Set(items.map((item) => item.id)).size).toBe(items.length);
  }
  for (const item of situations) expect(item.choices.some((choice) => choice.advised)).toBe(true);
});
