import { useState } from 'react';
import { ArrivalHeading } from './ArrivalHeading';
import { situations } from './situations';
import type { CoachingState } from './state';
import type { Update } from './useCoaching';

export function WorkLife({ state, update, today }: { state: CoachingState; update: Update; today: string }) {
  const [openId, setOpenId] = useState<string>();
  const [choice, setChoice] = useState<number>();
  const situation = situations.find((item) => item.id === openId);

  if (!situation) {
    return (
      <section>
        <h3>Les premières semaines, sans risque</h3>
        <p>Choisissez une situation et essayez une réaction. Il n'y a pas de piège : chaque choix montre où il mène.</p>
        <ul className="c-list">
          {situations.map((item) => (
            <li key={item.id} className={state.situations[item.id] ? 'done' : ''}>
              <div>
                <strong>{item.title}</strong>
                {state.situations[item.id] && <p className="c-muted">Déjà jouée</p>}
              </div>
              <button type="button" aria-label={`Jouer : ${item.title}`} onClick={() => { setOpenId(item.id); setChoice(undefined); }}>
                {state.situations[item.id] ? 'Rejouer' : 'Jouer'}
              </button>
            </li>
          ))}
        </ul>
        <p className="c-muted">Les repères de droit du travail valent pour la France et restent généraux. Votre contrat, votre convention collective ou l'inspection du travail donnent la règle exacte.</p>
      </section>
    );
  }

  const picked = choice === undefined ? undefined : situation.choices[choice];
  const pick = (index: number) => {
    setChoice(index);
    update((value) => ({ ...value, situations: { ...value.situations, [situation.id]: { choice: index, date: value.situations[situation.id]?.date ?? today } } }));
  };
  return (
    <section className="c-scene">
      <ArrivalHeading>{situation.title}</ArrivalHeading>
      <p>{situation.scene}</p>
      <div className="c-options" role="group" aria-label="Votre réaction">
        {situation.choices.map((item, index) => (
          <button key={index} type="button" aria-pressed={index === choice} onClick={() => pick(index)}>{item.text}</button>
        ))}
      </div>
      <div role="status">
        {picked && (
          <div className={picked.advised ? 'c-outcome done' : 'c-outcome'}>
            <p>{picked.outcome}</p>
            {!picked.advised && <p className="c-muted">Essayez une autre réaction pour comparer.</p>}
            <p><strong>À retenir :</strong> {situation.remember}</p>
          </div>
        )}
      </div>
      <button type="button" onClick={() => setOpenId(undefined)}>Retour aux situations</button>
    </section>
  );
}
