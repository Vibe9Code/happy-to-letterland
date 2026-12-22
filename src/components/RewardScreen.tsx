import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cheerLine, type FriendId } from '../data/friends';
import { sfx, speak, stopSpeech } from '../engine/audio';
import {
  awardStars,
  getState,
  MAX_PLAYS_PER_GAME_PER_DAY,
  splitTreat,
  starsFor,
  todayDaily,
  useProgress,
  type AwardOutcome,
} from '../engine/progress';
import { Friend } from './Friend';

interface Props {
  /** Rounds right first time */
  correct: number;
  total: number;
  bonus?: number;
  /** Records the best stars for this game's home card */
  gameId?: string;
  /** When QuestRunner already awarded each sub-game's stars, pass the combined outcome here so stars aren't double-counted. */
  preAwarded?: AwardOutcome;
  friend?: FriendId;
  /** Shows a green "Play again" button */
  onAgain?: () => void;
  onDone: () => void;
  doneLabel?: string;
  /** Shows a "My Town" button */
  onTown?: () => void;
  /** Replaces the default buttons */
  actions?: ReactNode;
  /** Said after the stars */
  extraLine?: string;
}

/**
 * Results card (Numberblocks-style): the friend cheers, 1–3 stars pop in, stars are added once,
 * any newly unlocked garden friend is announced, and daily treat jar progress (or celebration!) is shown.
 */
export function RewardScreen({
  correct,
  total,
  bonus = 0,
  gameId,
  preAwarded,
  friend = 'biscuit',
  onAgain,
  onDone,
  doneLabel = 'All games',
  onTown,
  actions,
  extraLine,
}: Props) {
  const gifts = useProgress().town.gifts;
  const displayStars = starsFor(correct, total, bonus);
  const [outcome, setOutcome] = useState<AwardOutcome | null>(preAwarded ?? null);
  const [title] = useState(cheerLine);
  const awarded = useRef(false);

  useEffect(() => {
    // Award exactly once (StrictMode double-invokes effects in dev; refs survive that).
    if (awarded.current) return;
    awarded.current = true;
    const res = preAwarded ?? awardStars(displayStars, gameId);
    if (!preAwarded) setOutcome(res);
    sfx('win');

    const { treatGoal } = getState();
    const daily = todayDaily();
    const { speech } = splitTreat(treatGoal.treat);
    const totalEarned = res.stars || displayStars;
    let treatLine = '';
    if (treatGoal.enabled && !daily.claimed) {
      if (res.justReachedGoal) {
        treatLine = ` You did it! You earned ${speech}! Go show a grown-up!`;
      } else if (daily.stars < treatGoal.target) {
        const left = treatGoal.target - daily.stars;
        if (res.capped) {
          treatLine = ` Try a different game to fill your treat jar!`;
        } else {
          treatLine = ` ${left} more ${left === 1 ? 'star' : 'stars'} to your ${speech}!`;
        }
      }
    }

    speak(
      `${title} ${totalEarned} ${totalEarned === 1 ? 'star' : 'stars'}!${res.critters.length ? ' A new friend came to your garden!' : ''}${treatLine}${extraLine ? ` ${extraLine}` : ''}`,
    );
  }, [displayStars, gameId, preAwarded, title, extraLine]);

  const { treatGoal } = getState();
  const daily = todayDaily();
  const treat = splitTreat(treatGoal.treat);
  const remaining = Math.max(0, treatGoal.target - daily.stars);
  const critters = outcome?.critters ?? [];
  const totalEarned = outcome?.stars ?? displayStars;

  return (
    <div className="overlay is-open" role="dialog" aria-modal="true" aria-labelledby="result-title">
      <div className="overlay-card result-card">
        <div className="result-friend">
          <Friend id={friend} mood="cheer" />
        </div>
        <div className="result-stars" aria-label={`${displayStars} of 3 stars`}>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={i < displayStars ? 'result-star is-on' : 'result-star'}
              style={{ animationDelay: `${300 + i * 260}ms` }}
              aria-hidden
            >
              ★
            </span>
          ))}
        </div>
        <h2 id="result-title">{title}</h2>
        {preAwarded && totalEarned > 3 && <p className="result-quest-total">⭐ +{totalEarned} stars earned in your Quest!</p>}
        {total > 0 && (
          <p className="overlay-sub">
            {correct} of {total} right first time{bonus > 0 ? ' + a bonus star' : ''}
          </p>
        )}
        {critters.length > 0 && (
          <p className="result-unlock">
            New garden friend! <span className="big-emoji">{critters.join(' ')}</span>
          </p>
        )}
        {treatGoal.enabled && outcome && !daily.claimed && (
          outcome.justReachedGoal ? (
            <div className="result-treat is-won" role="status">
              <span className="result-treat-emoji" aria-hidden>
                {treat.icon}
              </span>
              <strong>🎉 You did it! You earned {treat.label}!</strong>
              <span>Go show a grown-up!</span>
            </div>
          ) : daily.stars >= treatGoal.target ? (
            <div className="result-treat is-won" role="status">
              <span>
                {treat.icon} Your <strong>{treat.label}</strong> is ready! Go show a grown-up!
              </span>
            </div>
          ) : outcome.capped ? (
            <div className="result-treat is-cap" role="status">
              <span>
                {treat.icon} {daily.stars} / {treatGoal.target} stars today · This game counted {MAX_PLAYS_PER_GAME_PER_DAY} times today — try another game for your treat jar!
              </span>
            </div>
          ) : (
            <div className="result-treat" role="status">
              <span>
                {treat.icon} <strong>{daily.stars} / {treatGoal.target}</strong> stars today · {remaining} more{' '}
                {remaining === 1 ? 'star' : 'stars'} to your {treat.label}!
              </span>
            </div>
          )
        )}
        {gifts > 0 && (
          <p className="result-gift">
            🎁 {gifts} {gifts === 1 ? 'present' : 'presents'} waiting in your town!
          </p>
        )}
        {actions ?? (
          <div className="result-actions">
            {onAgain && (
              <button className="big-button again" onClick={onAgain}>
                Play again
              </button>
            )}
            {onTown && (
              <button
                className="big-button"
                onClick={() => {
                  stopSpeech();
                  sfx('tap');
                  onTown();
                }}
              >
                🏙️ My Town
              </button>
            )}
            <button className="big-button home" onClick={onDone}>
              {doneLabel}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
