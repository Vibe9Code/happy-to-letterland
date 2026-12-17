import { useEffect, useRef, useState } from 'react';
import { sfx, speak } from '../engine/audio';
import { addSeeds } from '../engine/progress';

interface Props {
  seeds: number;
  /** Button label, e.g. "Next game" or "Home" */
  doneLabel?: string;
  onDone: () => void;
}

/** Celebrates the end of a game, awards seeds once, and shows any newly unlocked garden critter. */
export function RewardScreen({ seeds, doneLabel = 'Home', onDone }: Props) {
  const [critters, setCritters] = useState<string[] | null>(null);
  const awarded = useRef(false);
  useEffect(() => {
    // Award exactly once (StrictMode double-invokes effects in dev; refs survive that).
    if (awarded.current) return;
    awarded.current = true;
    const unlocked = addSeeds(seeds);
    setCritters(unlocked);
    sfx('win');
    speak(unlocked.length ? `Well done! A new friend came to your garden!` : `Well done! You earned ${seeds} seeds!`);
  }, [seeds]);

  return (
    <div className="reward-screen">
      <div className="reward-burst" aria-hidden>
        🌟
      </div>
      <h1>Well done!</h1>
      <p className="reward-seeds">+{seeds} 🌱</p>
      {critters && critters.length > 0 && (
        <p className="reward-critter">
          New garden friend: <span className="big-emoji">{critters.join(' ')}</span>
        </p>
      )}
      <button className="big-btn primary" onClick={onDone}>
        {doneLabel}
      </button>
    </div>
  );
}
