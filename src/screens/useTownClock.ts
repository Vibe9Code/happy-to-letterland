import { useEffect, useState } from 'react';
import { useProgress } from '../engine/progress';
import { addTownTime, secondsToday } from '../engine/town';

const TICK_S = 5;
/** The light turns golden this long before bedtime. */
const DUSK_S = 120;

/** Counts today's time in Word Town (only on screen) and says when the sun sets. */
export function useTownClock(): { dusk: boolean; up: boolean } {
  const { town, settings } = useProgress();
  const [, tick] = useState(0);
  const limit = settings.townMinutes * 60;
  const up = limit > 0 && secondsToday(town) >= limit;
  useEffect(() => {
    const t = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      if (up) tick((n) => n + 1); // a new day may have started
      else addTownTime(TICK_S);
    }, TICK_S * 1000);
    return () => window.clearInterval(t);
  }, [up]);
  return { up, dusk: limit > 0 && !up && secondsToday(town) >= limit - DUSK_S };
}
