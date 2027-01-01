import { useState } from 'react';
import { type Mission, stages } from './journey';
import { badges, type CoachingState, isDone } from './state';
import type { Update } from './useCoaching';

interface Props {
  state: CoachingState;
  update: Update;
  today: string;
  open: (mission: Mission) => void;
}

export function Journey({ state, update, today, open }: Props) {
  const count = (missions: Mission[]) => missions.filter((mission) => isDone(state, mission)).length;
  const [selected, setSelected] = useState(
    () => (stages.find((stage) => count(stage.missions) < stage.missions.length) ?? stages[0]).id,
  );
  const stage = stages.find((item) => item.id === selected)!;

  const toggle = (mission: Mission, done: boolean) => update((value) => {
    const { [mission.id]: _, ...others } = value.missions;
    return { ...value, missions: done ? { ...others, [mission.id]: today } : others };
  });

  return (
    <>
      <section>
        <h3>Six étapes, dans l'ordre qui vous convient</h3>
        <ol className="c-route">
          {stages.map((item, index) => {
            const done = count(item.missions);
            return (
              <li key={item.id} className={done === item.missions.length ? 'done' : ''}>
                <button type="button" aria-pressed={item.id === selected} onClick={() => setSelected(item.id)}>
                  <span className="c-stop" aria-hidden="true">{index + 1}</span>
                  <span className="c-stop-name">{item.title}</span>
                  <span className="c-muted">{done} sur {item.missions.length}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>
      <section>
        <h3>{stage.title}</h3>
        <p>{stage.intro}</p>
        <ul className="c-list">
          {stage.missions.map((mission) => {
            const done = isDone(state, mission);
            return (
              <li key={mission.id} className={done ? 'done' : ''}>
                <div>
                  <strong>{mission.title}</strong>
                  <p className="c-muted">{mission.help}</p>
                </div>
                <span className="c-points">{done ? 'Fait' : `${mission.points} points`}</span>
                {(mission.view || mission.tab) && !done && (
                  <button type="button" aria-label={`Ouvrir : ${mission.title}`} onClick={() => open(mission)}>Ouvrir</button>
                )}
                {!mission.achieved && (
                  <button type="button" className={done ? 'c-quiet' : 'primary'} aria-label={`${done ? 'Annuler' : "C'est fait"} : ${mission.title}`}
                    onClick={() => toggle(mission, !done)}>
                    {done ? 'Annuler' : "C'est fait"}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>
      <section>
        <h3>Badges</h3>
        <ul className="c-badges">
          {badges.map((badge) => {
            const earned = badge.earned(state);
            return (
              <li key={badge.id} className={earned ? 'done' : ''}>
                <strong>{badge.name}</strong>
                <span className="c-muted">{badge.how}</span>
                <span className="c-points">{earned ? 'Obtenu' : 'À obtenir'}</span>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
