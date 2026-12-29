import { useMemo, useRef, useState } from 'react';
import type { BuiltInPlugin, PluginScreen } from '../api';
import './coaching.css';
import { Interview, type Session } from './Interview';
import { Journey } from './JourneyMap';
import type { Mission, Tab } from './journey';
import { buildQuestions } from './questions';
import { levelOf, pointsOf, toDay } from './state';
import { Strengths } from './StrengthsMap';
import { Today } from './Today';
import { useCoaching } from './useCoaching';
import { WorkLife } from './WorkLife';

const tabs: Record<Tab, string> = {
  today: "Aujourd'hui",
  journey: 'Parcours',
  interview: 'Entretien',
  strengths: 'Savoir-être',
  work: 'Au travail',
};

const Screen: PluginScreen = ({ host, resume, targets }) => {
  const { state, update, loadFailed, saveFailed, announcement, clearAnnouncement } = useCoaching(host.storage);
  const [tab, setTab] = useState<Tab>('today');
  const root = useRef<HTMLDivElement>(null);
  // Kept here so that looking at another tab does not interrupt a simulation.
  const [session, setSession] = useState<Session>();
  const questions = useMemo(() => buildQuestions(resume, targets), [resume, targets]);

  if (loadFailed) {
    return <div className="coaching"><p role="alert">Votre progression n'a pas pu être lue. Elle n'a pas été modifiée : fermez puis rouvrez AutoCV pour réessayer.</p></div>;
  }
  if (!state) return <div className="coaching" aria-busy="true" />;

  const points = pointsOf(state);
  const level = levelOf(points);
  const today = toDay(new Date());
  const show = (next: Tab) => {
    setTab(next);
    clearAnnouncement();
    root.current?.scrollIntoView();
  };
  const open = (mission: Mission) => {
    if (mission.view) host.openView({ name: mission.view });
    else show(mission.tab ?? 'journey');
  };
  const shared = { state, update, today };

  return (
    <div className="coaching" ref={root}>
      <header className="c-header">
        <div>
          <h2>{level.name}</h2>
          <p className="c-muted">
            Niveau {level.number}, {points} points
            {level.next && `. Encore ${level.next.from - points} avant « ${level.next.name} »`}
          </p>
        </div>
        {level.next && (
          <progress aria-label="Progression vers le niveau suivant" value={points - level.from} max={level.next.from - level.from} />
        )}
      </header>
      <nav className="c-tabs" aria-label="Coaching">
        {(Object.keys(tabs) as Tab[]).map((key) => (
          <button key={key} type="button" aria-current={tab === key ? 'page' : undefined} onClick={() => show(key)}>
            {tabs[key]}
          </button>
        ))}
      </nav>
      <p className="c-news" role="status">{announcement}</p>
      {saveFailed && <p role="alert" className="c-alert">L'enregistrement a échoué. Vos derniers changements seront perdus si vous fermez AutoCV. Vérifiez l'espace disponible, puis modifiez quelque chose pour réessayer.</p>}
      {tab === 'today' && <Today {...shared} open={open} />}
      {tab === 'journey' && <Journey {...shared} open={open} />}
      {tab === 'interview' && <Interview {...shared} resume={resume} questions={questions} session={session} setSession={setSession} />}
      {tab === 'strengths' && <Strengths {...shared} />}
      {tab === 'work' && <WorkLife {...shared} />}
    </div>
  );
};

export const coaching: BuiltInPlugin = {
  id: 'coaching',
  name: 'Coaching',
  version: '1.0.0',
  author: 'AutoCV',
  description: "Avancer pas à pas dans sa recherche d'emploi, s'entraîner à l'entretien et préparer son arrivée dans un poste.",
  Screen,
};
