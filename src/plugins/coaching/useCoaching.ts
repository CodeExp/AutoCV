import { useCallback, useEffect, useRef, useState } from 'react';
import type { PluginHost } from '../api';
import { stages } from './journey';
import { badges, type CoachingState, isDone, levelOf, pointsOf, readState } from './state';

export type Update = (change: (state: CoachingState) => CoachingState) => void;

/** What the last change earned, to say it out loud. */
function news(before: CoachingState, after: CoachingState): string {
  const gained = pointsOf(after) - pointsOf(before);
  const missions = stages.flatMap((stage) => stage.missions).filter((item) => isDone(after, item) && !isDone(before, item));
  const earned = badges.filter((item) => item.earned(after) && !item.earned(before));
  const level = levelOf(pointsOf(after));
  return [
    ...missions.map((item) => `Mission accomplie : ${item.title}.`),
    ...earned.map((item) => `Nouveau badge : ${item.name}.`),
    ...(level.number > levelOf(pointsOf(before)).number ? [`Vous passez au niveau « ${level.name} ».`] : []),
    ...(gained > 0 ? [`+${gained} points`] : []),
  ].join(' ');
}

export function useCoaching(storage: PluginHost['storage']) {
  const [state, setState] = useState<CoachingState>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const current = useRef<CoachingState>(undefined);
  const saving = useRef(false);

  useEffect(() => {
    let active = true;
    storage.load().then(
      (value) => {
        if (!active) return;
        current.current = readState(value);
        setState(current.current);
      },
      // Nothing is shown to edit: saving would replace data that is still on disk.
      () => active && setLoadFailed(true),
    );
    return () => { active = false; };
  }, [storage]);

  /** One write at a time, always ending with the latest state. */
  const save = useCallback(async () => {
    if (saving.current) return;
    saving.current = true;
    let written: CoachingState | undefined;
    try {
      while (written !== current.current) {
        const next = current.current;
        await storage.save(next);
        written = next;
      }
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    } finally {
      saving.current = false;
    }
  }, [storage]);

  const update: Update = useCallback((change) => {
    const before = current.current;
    if (!before) return;
    const after = change(before);
    current.current = after;
    setState(after);
    const message = news(before, after);
    if (message) setAnnouncement(message);
    else if (pointsOf(after) < pointsOf(before)) setAnnouncement('');
    void save();
  }, [save]);

  const clearAnnouncement = useCallback(() => setAnnouncement(''), []);

  return { state, update, loadFailed, saveFailed, announcement, clearAnnouncement };
}
