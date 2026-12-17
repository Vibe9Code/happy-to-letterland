import { useEffect, useRef, useState } from 'react';
import { cheerLine, type FriendId } from '../data/friends';
import { sfx, speak } from '../engine/audio';
import { addStars, starsFor } from '../engine/progress';
import { Friend } from './Friend';

interface Props {
  /** Rounds right first time */
  correct: number;
  total: number;
  bonus?: number;
  /** Records the best stars for this game's home card */
  gameId?: string;
  friend?: FriendId;
  /** Shows a green "Play again" button */
  onAgain?: () => void;
  onDone: () => void;
  doneLabel?: string;
}

/**
 * Results card (Numberblocks-style): the friend cheers, 1–3 stars pop in, stars are added once,
 * and any newly unlocked garden friend is announced.
 */
export function RewardScreen({ correct, total, bonus = 0, gameId, friend = 'biscuit', onAgain, onDone, doneLabel = 'All games' }: Props) {
  const stars = starsFor(correct, total, bonus);
  const [critters, setCritters] = useState<string[]>([]);
  const [title] = useState(cheerLine);
  const awarded = useRef(false);

  useEffect(() => {
    // Award exactly once (StrictMode double-invokes effects in dev; refs survive that).
    if (awarded.current) return;
    awarded.current = true;
    const unlocked = addStars(stars, gameId);
    setCritters(unlocked);
    sfx('win');
    speak(
      `${title} ${stars} ${stars === 1 ? 'star' : 'stars'}!${unlocked.length ? ' A new friend came to your garden!' : ''}`,
    );
  }, [stars, gameId, title]);

  return (
    <div className="overlay is-open" role="dialog" aria-modal="true" aria-labelledby="result-title">
      <div className="overlay-card result-card">
        <div className="result-friend">
          <Friend id={friend} mood="cheer" />
        </div>
        <div className="result-stars" aria-label={`${stars} of 3 stars`}>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={i < stars ? 'result-star is-on' : 'result-star'}
              style={{ animationDelay: `${300 + i * 260}ms` }}
              aria-hidden
            >
              ★
            </span>
          ))}
        </div>
        <h2 id="result-title">{title}</h2>
        {total > 0 && (
          <p className="overlay-sub">
            {correct} of {total} right first time{bonus > 0 ? ' + a pencil star ✏️' : ''}
          </p>
        )}
        {critters.length > 0 && (
          <p className="result-unlock">
            New garden friend! <span className="big-emoji">{critters.join(' ')}</span>
          </p>
        )}
        <div className="result-actions">
          {onAgain && (
            <button className="big-button again" onClick={onAgain}>
              Play again
            </button>
          )}
          <button className="big-button home" onClick={onDone}>
            {doneLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
