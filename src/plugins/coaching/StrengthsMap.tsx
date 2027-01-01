import { Choice } from './Interview';
import type { CoachingState } from './state';
import { strengthLevels, strengths } from './strengths';
import type { Update } from './useCoaching';

export function Strengths({ state, update }: { state: CoachingState; update: Update }) {
  const change = (id: string, fields: Partial<CoachingState['strengths'][string]>) =>
    update((value) => ({
      ...value,
      strengths: { ...value.strengths, [id]: { ...(value.strengths[id] ?? { level: 0, proof: '' }), ...fields } },
    }));
  return (
    <section>
      <h3>Ce que vous apportez, preuves à l'appui</h3>
      <p>Commencez par trois savoir-être qui comptent pour le métier visé. Vos preuves vous seront rappelées pendant l'entraînement à l'entretien.</p>
      <ul className="c-strengths">
        {strengths.map((item) => {
          const own = state.strengths[item.id];
          return (
            <li key={item.id} className={own?.proof.trim() ? 'done' : ''}>
              <h4>{item.name}</h4>
              <p className="c-muted">{item.meaning}</p>
              <Choice legend="Où en êtes-vous ?" name={`c-level-${item.id}`} options={strengthLevels} value={own?.level}
                onChange={(level) => change(item.id, { level })} />
              <label htmlFor={`c-proof-${item.id}`}>{item.prompt}</label>
              <textarea id={`c-proof-${item.id}`} rows={2} value={own?.proof ?? ''} onChange={(event) => change(item.id, { proof: event.target.value })} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
