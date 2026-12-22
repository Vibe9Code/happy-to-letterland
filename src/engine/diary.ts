import { useCallback, useEffect, useRef } from 'react';
import { localDate, logVisit } from './progress';

/** Shorter visits are ignored (mis-taps, and StrictMode's trial mount). */
const MIN_MS = 5000;

/**
 * Time one visit to a game or to Word Town. Only time on screen counts, and the entry is saved when the
 * page is hidden as well as when she leaves. The returned function marks the visit finished.
 * With `alwaysFinished`, the place has no end (Word Town).
 */
export function useDiary(activity: string, alwaysFinished = false): () => void {
  const finishRef = useRef<() => void>(() => undefined);
  useEffect(() => {
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const date = localDate();
    let total = 0;
    let since: number | null = document.visibilityState === 'hidden' ? null : performance.now();
    let finished = false;
    const pause = () => {
      if (since !== null) total += performance.now() - since;
      since = null;
    };
    const save = () => {
      if (total >= MIN_MS) logVisit({ id, date, activity, sec: Math.round(total / 1000), finished: finished || alwaysFinished });
    };
    const hide = () => {
      pause();
      if (!finished) save();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') hide();
      else if (!finished && since === null) since = performance.now();
    };
    finishRef.current = () => {
      if (finished) return;
      pause();
      finished = true;
      save();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', hide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', hide);
      hide();
    };
  }, [activity, alwaysFinished]);
  return useCallback(() => finishRef.current(), []);
}
