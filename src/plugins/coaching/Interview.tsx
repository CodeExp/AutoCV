import { useEffect, useState } from 'react';
import type { Resume } from '../../resume';
import { ArrivalHeading } from './ArrivalHeading';
import { answerText, drawSimulation, type Question, questionKinds, remindersFor, reread } from './questions';
import {
  type CoachingState, type Criterion, criteria, type Draft, emptyDraft, newId, type Rating,
} from './state';
import { formatDay } from './Today';
import type { Update } from './useCoaching';

/** Questions being practised, one after the other. */
export interface Session {
  questions: Question[];
  index: number;
  simulation: boolean;
}

interface Props {
  state: CoachingState;
  update: Update;
  today: string;
  resume: Resume;
  questions: Question[];
  session: Session | undefined;
  setSession: (session: Session | undefined) => void;
}

export function Interview(props: Props) {
  const { state, today, questions, session, setSession } = props;
  if (session && session.index < session.questions.length) {
    return <Practice key={session.questions[session.index].id} {...props} session={session} />;
  }
  if (session) return <Debrief {...props} session={session} />;

  const times = (question: Question) => state.answers.filter((answer) => answer.questionId === question.id).length;
  return (
    <>
      <section>
        <h3>Une simulation complète</h3>
        <p>Cinq questions à la suite, du « présentez-vous » à la conclusion. Comptez une vingtaine de minutes, à voix haute si possible.</p>
        <button type="button" className="primary"
          onClick={() => setSession({ questions: drawSimulation(questions, state.answers), index: 0, simulation: true })}>
          Commencer la simulation
        </button>
        <Breathing key={today} />
      </section>
      {Object.entries(questionKinds).map(([kind, title]) => (
        <section key={kind}>
          <h3>{title}</h3>
          <ul className="c-list">
            {questions.filter((question) => question.kind === kind).map((question) => (
              <li key={question.id}>
                <div>
                  <strong>{question.text}</strong>
                  {times(question) > 0 && <p className="c-muted">Préparée {times(question)} fois</p>}
                </div>
                <button type="button" aria-label={`S'entraîner : ${question.text}`}
                  onClick={() => setSession({ questions: [question], index: 0, simulation: false })}>
                  S'entraîner
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

const steps: [keyof Draft, string, string][] = [
  ['situation', 'Situation', 'Où, quand, avec qui ?'],
  ['task', 'Tâche', 'Que fallait-il faire, et pourquoi était-ce difficile ?'],
  ['action', 'Action', "Qu'avez-vous fait, vous ?"],
  ['result', 'Résultat', "Qu'est-ce qui a changé ? Un nombre, un délai, un avis reçu."],
];

const ratingLabels = ['À revoir', 'En progrès', "À l'aise"];

function Practice({ state, update, today, resume, session, setSession }: Props & { session: Session }) {
  const question = session.questions[session.index];
  const story = Boolean(question.story);
  const draft = state.drafts[question.id] ?? emptyDraft();
  const [ratings, setRatings] = useState<Partial<Record<Criterion, Rating>>>({});
  const [notes, setNotes] = useState<string[]>();
  const previous = state.answers.filter((answer) => answer.questionId === question.id).at(-1);
  const reminders = remindersFor(question, resume, state);
  const complete = Object.keys(ratings).length === Object.keys(criteria).length;

  const write = (change: Partial<Draft>) =>
    update((value) => ({ ...value, drafts: { ...value.drafts, [question.id]: { ...draft, ...change } } }));
  const finish = () => {
    const last = session.index === session.questions.length - 1;
    update((value) => {
      const { [question.id]: written, ...drafts } = value.drafts;
      return {
        ...value,
        drafts,
        answers: [...value.answers, { id: newId(), questionId: question.id, date: today, ...emptyDraft(), ...written, ratings }],
        simulations: session.simulation && last ? [...value.simulations, today] : value.simulations,
      };
    });
    setSession(last && !session.simulation ? undefined : { ...session, index: session.index + 1 });
  };

  return (
    <div className="c-practice">
      <section>
        <p className="c-muted">
          {session.simulation ? `Question ${session.index + 1} sur ${session.questions.length}` : questionKinds[question.kind]}
        </p>
        <ArrivalHeading className="c-question">{question.text}</ArrivalHeading>
        <Timer />
        <details>
          <summary>Ce que l'on cherche à savoir</summary>
          <p>{question.behind}</p>
        </details>
        <details open={!session.simulation}>
          <summary>Un conseil</summary>
          <p>{question.tip}</p>
        </details>
        {reminders.length > 0 && (
          <details open={!session.simulation}>
            <summary>À portée de main dans votre parcours</summary>
            <ul>{reminders.map((line, index) => <li key={index}>{line}</li>)}</ul>
          </details>
        )}
        {previous && answerText(previous) && (
          <details>
            <summary>Votre réponse du {formatDay(previous.date)}</summary>
            <p className="c-pre">{answerText(previous)}</p>
            {!answerText(draft) && (
              <button type="button" onClick={() => {
                const { text, situation, task, action, result } = previous;
                write({ text, situation, task, action, result });
              }}>Repartir de cette réponse</button>
            )}
          </details>
        )}
      </section>

      <section>
        <h3>Votre réponse</h3>
        <p className="c-muted">Dites-la à voix haute. L'écrire est facultatif, mais aide à la retenir.</p>
        {story
          ? steps.map(([field, label, hint]) => (
              <div key={field} className="c-field">
                <label htmlFor={`c-${field}`}>{label}</label>
                <textarea id={`c-${field}`} rows={2} placeholder={hint} value={draft[field]} onChange={(event) => write({ [field]: event.target.value })} />
              </div>
            ))
          : (
              <div className="c-field">
                <label htmlFor="c-text">Vos idées clés</label>
                <textarea id="c-text" rows={6} value={draft.text} onChange={(event) => write({ text: event.target.value })} />
              </div>
            )}
        <button type="button" disabled={!answerText(draft)} onClick={() => setNotes(reread(draft, story))}>Relire avec moi</button>
        <div role="status">
          {notes && <ul className="c-notes">{notes.map((note) => <li key={note}>{note}</li>)}</ul>}
        </div>
      </section>

      <section>
        <h3>Comment c'était ?</h3>
        {(Object.entries(criteria) as [Criterion, string][]).map(([key, label]) => (
          <Choice key={key} legend={label} name={`c-${key}`} options={ratingLabels} value={ratings[key]}
            onChange={(value) => setRatings({ ...ratings, [key]: value })} />
        ))}
        <div className="c-actions">
          <button type="button" className="primary" disabled={!complete} onClick={finish}>
            {session.simulation && session.index < session.questions.length - 1 ? 'Question suivante' : 'Terminer'}
          </button>
          <button type="button" onClick={() => setSession(undefined)}>
            {session.simulation ? 'Arrêter la simulation' : 'Retour aux questions'}
          </button>
          {!complete && <span className="c-muted">Évaluez les cinq points pour continuer.</span>}
        </div>
      </section>
    </div>
  );
}

function Debrief({ state, session, setSession }: Props & { session: Session }) {
  const answers = state.answers.slice(-session.questions.length);
  const totals = (Object.keys(criteria) as Criterion[]).map((key) => ({
    label: criteria[key],
    total: answers.reduce<number>((sum, answer) => sum + (answer.ratings[key] ?? 0), 0),
  }));
  const best = Math.max(...totals.map((item) => item.total));
  const worst = Math.min(...totals.map((item) => item.total));
  return (
    <section>
      <ArrivalHeading>Simulation terminée</ArrivalHeading>
      <p>Vous avez tenu cinq questions d'affilée. Voici ce que disent vos propres évaluations.</p>
      {best > 0 && <p><strong>Votre appui :</strong> « {totals.find((item) => item.total === best)!.label} ».</p>}
      {worst < best && <p><strong>À travailler en premier :</strong> « {totals.find((item) => item.total === worst)!.label} ».</p>}
      <p className="c-muted">Un seul point à la fois suffit. Reprenez une question demain en ne pensant qu'à celui-là.</p>
      <button type="button" className="primary" onClick={() => setSession(undefined)}>Retour aux questions</button>
    </section>
  );
}

export function Choice({ legend, name, options, value, onChange }: {
  legend: string;
  name: string;
  options: readonly string[];
  value: Rating | undefined;
  onChange: (value: Rating) => void;
}) {
  return (
    <fieldset className="c-choice">
      <legend>{legend}</legend>
      {options.map((option, index) => (
        <label key={option}>
          <input type="radio" name={name} checked={value === index} onChange={() => onChange(index as Rating)} />
          <span>{option}</span>
        </label>
      ))}
    </fieldset>
  );
}

const TARGET_SECONDS = 120;

function Timer() {
  const [startedAt, setStartedAt] = useState<number>();
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (startedAt === undefined) return;
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt) / 1000)), 250);
    return () => clearInterval(timer);
  }, [startedAt]);
  const running = startedAt !== undefined;
  return (
    <div className="c-timer">
      <button type="button" className={running ? '' : 'primary'} onClick={() => {
        setStartedAt(running ? undefined : Date.now());
        if (!running) setSeconds(0);
      }}>
        {running ? 'Arrêter' : seconds ? 'Recommencer' : 'Répondre à voix haute'}
      </button>
      <span className="c-clock" role="timer">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</span>
      <span className="c-muted" role="status">
        {seconds >= TARGET_SECONDS ? 'Deux minutes : il est temps de conclure.' : running ? 'Visez moins de deux minutes.' : ''}
      </span>
    </div>
  );
}

const BREATH_SECONDS = 5;

/** One minute at six breaths a minute. */
function Breathing() {
  const [seconds, setSeconds] = useState<number>();
  useEffect(() => {
    if (seconds === undefined || seconds >= 60) return;
    const timer = setTimeout(() => setSeconds(seconds + 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
  const active = seconds !== undefined && seconds < 60;
  const inhale = active && Math.floor(seconds / BREATH_SECONDS) % 2 === 0;
  return (
    <div className="c-breathing">
      <button type="button" onClick={() => setSeconds(active ? undefined : 0)}>{active ? 'Arrêter' : 'Respirer une minute avant'}</button>
      {active && <span className={inhale ? 'c-breath in' : 'c-breath'} aria-hidden="true" />}
      <span role="status">{active ? (inhale ? 'Inspirez doucement' : 'Soufflez lentement') : seconds === undefined ? '' : 'Voilà. Vous pouvez commencer.'}</span>
    </div>
  );
}
