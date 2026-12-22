import { useCallback, useRef, useState } from 'react';
import type { Sequencer } from './shared';

export const PEEK_SECONDS = 3;
const SKIP_AFTER_MS = 1500;

/**
 * The peek card after a wrong spelling. It shows while the coaching line is spoken and covers when the
 * speech has finished and 3 seconds have passed, or straight away with "I'm ready!".
 */
export function usePeek(seq: Sequencer) {
  /** null = no card; 3, 2, 1, then 0 while the coach is still talking */
  const [left, setLeft] = useState<number | null>(null);
  const [canSkip, setCanSkip] = useState(false);
  const current = useRef<(() => void) | null>(null);

  const reset = useCallback(() => {
    current.current = null;
    setLeft(null);
    setCanSkip(false);
  }, []);

  /** Cover the word now (used by the button, and by the timers). */
  const skip = useCallback(() => {
    const cover = current.current;
    if (!cover) return;
    reset();
    cover();
  }, [reset]);

  const start = useCallback(
    (line: string, cover: () => void) => {
      const run = () => cover();
      current.current = run;
      let spoken = false;
      let timed = false;
      const live = () => current.current === run;
      const maybeCover = () => {
        if (spoken && timed && live()) skip();
      };
      setLeft(PEEK_SECONDS);
      setCanSkip(false);
      for (let s = PEEK_SECONDS - 1; s >= 0; s--) {
        seq.later(() => {
          if (!live()) return;
          setLeft(s);
          if (s === 0) {
            timed = true;
            maybeCover();
          }
        }, (PEEK_SECONDS - s) * 1000);
      }
      seq.later(() => {
        if (live()) setCanSkip(true);
      }, SKIP_AFTER_MS);
      seq.speakThen(line, () => {
        spoken = true;
        maybeCover();
      });
    },
    [seq, skip],
  );

  return { left, canSkip, start, skip, reset };
}
