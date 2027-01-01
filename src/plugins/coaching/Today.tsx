import { type FormEvent, useState } from 'react';
import type { Mission } from './journey';
import {
  type Action, type ActionKind, actionKinds, addDays, type CoachingState, newId, nextMissions, stepsInWeek, toFollowUp,
} from './state';
import type { Update } from './useCoaching';

export const formatDay = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

interface Props {
  state: CoachingState;
  update: Update;
  today: string;
  open: (mission: Mission) => void;
}

export function Today({ state, update, today, open }: Props) {
  const steps = stepsInWeek(state, today);
  const goal = state.goal;
  const followUps = toFollowUp(state, today);
  const addAction = (action: Omit<Action, 'id'>) =>
    update((value) => ({ ...value, actions: [...value.actions, { id: newId(), ...action }] }));
  const setGoal = (change: Partial<CoachingState['goal']>) =>
    update((value) => ({ ...value, goal: { ...value.goal, ...change } }));

  return (
    <div className="c-columns">
      <div>
        <section>
          <h3>Votre semaine</h3>
          <p className="c-week" role="img" aria-label={`${steps} pas sur ${goal.weekly} cette semaine`}>
            {Array.from({ length: Math.max(goal.weekly, Math.min(steps, 20)) }, (_, index) => (
              <span key={index} className={index < steps ? 'done' : ''} />
            ))}
          </p>
          <p>
            {steps >= goal.weekly
              ? `${steps} pas cette semaine, votre objectif est atteint. Vous pouvez aussi vous reposer.`
              : `${steps} pas sur ${goal.weekly} cette semaine. Une démarche, une réponse préparée ou une mission comptent chacune pour un pas.`}
          </p>
        </section>

        <section>
          <h3>Pour avancer maintenant</h3>
          <ul className="c-list">
            {followUps.map((item) => (
              <li key={item.id}>
                <div>
                  <strong>Relancer : {item.note || 'candidature sans titre'}</strong>
                  <p className="c-muted">Envoyée le {formatDay(item.date)}. Un message bref suffit.</p>
                </div>
                <button type="button" onClick={() => addAction({ kind: 'relance', date: today, note: item.note, about: item.id })}>C'est fait</button>
              </li>
            ))}
            {nextMissions(state, 3).map((mission) => (
              <li key={mission.id}>
                <div>
                  <strong>{mission.title}</strong>
                  <p className="c-muted">{mission.help}</p>
                </div>
                {mission.id !== 'objectif' && mission.tab !== 'today' && (
                  <button type="button" aria-label={`Ouvrir : ${mission.title}`} onClick={() => open(mission)}>Ouvrir</button>
                )}
              </li>
            ))}
          </ul>
        </section>

        <LogAction today={today} onAdd={addAction} />
        <ActionList state={state} update={update} />
      </div>

      <div>
        <section>
          <h3>Votre objectif</h3>
          <label htmlFor="c-goal">Ce que vous voulez atteindre</label>
          <textarea id="c-goal" rows={3} value={goal.text} placeholder="Exemple : décrocher deux entretiens en restauration à Nantes"
            onChange={(event) => setGoal({ text: event.target.value })} />
          <div className="c-pair">
            <div>
              <label htmlFor="c-deadline">Avant le</label>
              <input id="c-deadline" type="date" value={goal.deadline} onChange={(event) => setGoal({ deadline: event.target.value })} />
            </div>
            <div>
              <label htmlFor="c-weekly">Pas par semaine</label>
              <select id="c-weekly" value={goal.weekly} onChange={(event) => setGoal({ weekly: Number(event.target.value) })}>
                {Array.from({ length: 20 }, (_, index) => <option key={index}>{index + 1}</option>)}
              </select>
            </div>
          </div>
          {goal.deadline && goal.deadline < today && (
            <p className="c-hint">La date est passée. Atteint ou non, choisissez la suite : une nouvelle date ou un nouvel objectif.</p>
          )}
        </section>
        <Wins state={state} update={update} today={today} />
      </div>
    </div>
  );
}

function LogAction({ today, onAdd }: { today: string; onAdd: (action: Omit<Action, 'id'>) => void }) {
  const [kind, setKind] = useState<ActionKind>('candidature');
  const [date, setDate] = useState(today);
  const [note, setNote] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onAdd({ kind, date, note: note.trim(), about: '' });
    setNote('');
  };
  return (
    <section>
      <h3>Noter une démarche</h3>
      <form className="c-log" onSubmit={submit}>
        <div>
          <label htmlFor="c-kind">Type</label>
          <select id="c-kind" value={kind} onChange={(event) => setKind(event.target.value as ActionKind)}>
            {Object.entries(actionKinds).map(([key, item]) => <option key={key} value={key}>{item.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="c-date">Date</label>
          <input id="c-date" type="date" required min={addDays(today, -365)} max={today} value={date} onChange={(event) => setDate(event.target.value)} />
        </div>
        <div className="c-grow">
          <label htmlFor="c-note">Avec qui, pour quoi</label>
          <input id="c-note" value={note} placeholder="Exemple : serveur, Le Phare" onChange={(event) => setNote(event.target.value)} />
        </div>
        <button type="submit" className="primary">Noter</button>
      </form>
    </section>
  );
}

function ActionList({ state, update }: Pick<Props, 'state' | 'update'>) {
  const [all, setAll] = useState(false);
  if (!state.actions.length) return null;
  const sorted = [...state.actions].reverse().sort((a, b) => b.date.localeCompare(a.date));
  return (
    <section>
      <h3>Vos démarches</h3>
      <ul className="c-list">
        {(all ? sorted : sorted.slice(0, 5)).map((item) => (
          <li key={item.id}>
            <div>
              <strong>{actionKinds[item.kind].label}{item.note && ` : ${item.note}`}</strong>
              <p className="c-muted">{formatDay(item.date)}</p>
            </div>
            <button type="button" className="c-quiet" aria-label={`Retirer ${actionKinds[item.kind].label} ${item.note}`}
              onClick={() => update((value) => ({ ...value, actions: value.actions.filter((other) => other.id !== item.id) }))}>
              Retirer
            </button>
          </li>
        ))}
      </ul>
      {sorted.length > 5 && (
        <button type="button" onClick={() => setAll(!all)}>{all ? 'Voir les dernières' : `Voir les ${sorted.length} démarches`}</button>
      )}
    </section>
  );
}

function Wins({ state, update, today }: Pick<Props, 'state' | 'update' | 'today'>) {
  const [text, setText] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    update((value) => ({ ...value, wins: [...value.wins, { id: newId(), date: today, text: text.trim() }] }));
    setText('');
  };
  return (
    <section>
      <h3>Carnet de réussites</h3>
      <p className="c-muted">Un appel osé, un compliment, une chose apprise. À relire les jours sans.</p>
      <form className="c-log" onSubmit={submit}>
        <div className="c-grow">
          <label htmlFor="c-win">Aujourd'hui, j'ai réussi à</label>
          <input id="c-win" value={text} onChange={(event) => setText(event.target.value)} />
        </div>
        <button type="submit">Ajouter</button>
      </form>
      <ul className="c-list">
        {[...state.wins].reverse().map((win) => (
          <li key={win.id}>
            <div>
              <strong>{win.text}</strong>
              <p className="c-muted">{formatDay(win.date)}</p>
            </div>
            <button type="button" className="c-quiet" aria-label={`Retirer ${win.text}`}
              onClick={() => update((value) => ({ ...value, wins: value.wins.filter((other) => other.id !== win.id) }))}>
              Retirer
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
