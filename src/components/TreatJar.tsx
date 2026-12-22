import { useState, type CSSProperties } from 'react';
import { sfx, speak } from '../engine/audio';
import { claimDailyTreat, claimOwedTreat, splitTreat, todayDaily, updateTreatGoal, useProgress } from '../engine/progress';
import { Friend } from './Friend';
import { PinModal } from './PinModal';
import './TreatJar.css';

/** Treats earned on earlier days, above today's jar. Same grown-up PIN, oldest first. */
function OwedTreats() {
  const { owedTreats, treatGoal } = useProgress();
  const [askPin, setAskPin] = useState(false);
  if (owedTreats.length === 0) return null;
  const { icon, label, speech } = splitTreat(owedTreats[0].treat);
  const more = owedTreats.length - 1;
  return (
    <>
      <section className="treat-card is-ready is-owed" aria-label="A treat is waiting">
        <button type="button" className="treat-owed-top" onClick={() => speak(`${speech} is waiting for you! Go show a grown-up!`)}>
          <span className="treat-owed-icon" aria-hidden>
            {icon}
          </span>
          <span className="treat-ready-text">
            <strong>{label} is waiting for you!</strong>
            {more > 0 && <span>and {more} more</span>}
          </span>
        </button>
        <div className="treat-ready-bar">
          <button
            type="button"
            className="treat-given-btn"
            onClick={() => {
              sfx('tap');
              setAskPin(true);
            }}
          >
            🔐 Grown-up: Treat given ✓
          </button>
        </div>
      </section>
      {askPin && (
        <PinModal
          mode={treatGoal.pin ? 'verify' : 'create'}
          expectedPin={treatGoal.pin}
          title={treatGoal.pin ? 'Mark treat given' : 'Set a grown-up PIN first'}
          subtitle={
            treatGoal.pin
              ? `Enter your 4-digit PIN after giving ${label}.`
              : 'Choose a 4-digit PIN so only a grown-up can mark treats given.'
          }
          onSuccess={(pin) => {
            if (!treatGoal.pin) updateTreatGoal({ pin });
            claimOwedTreat();
            setAskPin(false);
            sfx('win');
          }}
          onCancel={() => setAskPin(false)}
        />
      )}
    </>
  );
}

/**
 * Home-screen Daily Treat Jar (shown only when a grown-up turns on Daily treat goal).
 *  - Filling: glass jar filling with stars + "X / Y stars today · Z more stars to your treat!"
 *  - Reached: big celebration banner ("You did it! You earned ... Go show a grown-up.") + PIN-gated "Treat given ✓"
 *  - Claimed: cheerful compact "Treat earned today! ✓" card until midnight
 */
export function TreatJar() {
  return (
    <>
      <OwedTreats />
      <TodayJar />
    </>
  );
}

function TodayJar() {
  const state = useProgress();
  const { treatGoal } = state;
  const [askPin, setAskPin] = useState(false);

  if (!treatGoal.enabled) return null;

  const daily = todayDaily(state);
  const { icon, label, speech } = splitTreat(treatGoal.treat);
  const shownStars = Math.min(daily.stars, treatGoal.target);
  const remaining = Math.max(0, treatGoal.target - daily.stars);
  const pct = Math.min(100, Math.round((shownStars / Math.max(1, treatGoal.target)) * 100));
  const reached = daily.stars >= treatGoal.target;

  const announce = () => {
    sfx('chime');
    if (daily.claimed) {
      speak(`You already earned ${speech} today! A new treat jar starts tomorrow!`);
    } else if (reached) {
      speak(`You did it! You earned ${speech}! Go show a grown-up!`);
    } else if (daily.stars === 0) {
      speak(`Earn ${treatGoal.target} stars today for ${speech}!`);
    } else {
      speak(`You have ${daily.stars} ${daily.stars === 1 ? 'star' : 'stars'} today! ${remaining} more ${remaining === 1 ? 'star' : 'stars'} to your ${speech}!`);
    }
  };

  const handleMarkGiven = () => {
    sfx('tap');
    setAskPin(true);
  };

  if (daily.claimed) {
    return (
      <section className="treat-card is-claimed" aria-label="Daily treat earned">
        <button type="button" className="treat-claimed-btn" onClick={announce}>
          <span className="treat-claimed-icon" aria-hidden>
            {icon}
          </span>
          <span className="treat-claimed-text">
            <strong>{label} earned today! ✓</strong>
            <span>
              {daily.stars} / {treatGoal.target} ⭐ today · New treat jar tomorrow!
            </span>
          </span>
        </button>
      </section>
    );
  }

  if (reached) {
    return (
      <>
        <section className="treat-card is-ready" aria-label="Daily treat goal reached">
          <div className="treat-ready-top" onClick={announce}>
            <div className="treat-ready-icon" aria-hidden>
              <span>{icon}</span>
            </div>
            <div className="treat-ready-text">
              <div className="treat-ready-kicker">🎉 You did it!</div>
              <h2 className="treat-ready-title">
                You earned <strong>{label}</strong>!
              </h2>
              <p className="treat-ready-sub">
                ⭐ {daily.stars} / {treatGoal.target} stars today · Go show a grown-up!
              </p>
            </div>
            <div className="treat-ready-friend" aria-hidden>
              <Friend id="biscuit" mood="cheer" />
            </div>
          </div>
          <div className="treat-ready-bar">
            <button type="button" className="treat-given-btn" onClick={handleMarkGiven}>
              🔐 Grown-up: Treat given ✓
            </button>
          </div>
        </section>

        {askPin && (
          <PinModal
            mode={treatGoal.pin ? 'verify' : 'create'}
            expectedPin={treatGoal.pin}
            title={treatGoal.pin ? 'Mark treat given' : 'Set a grown-up PIN first'}
            subtitle={
              treatGoal.pin
                ? `Enter your 4-digit PIN after giving ${label}.`
                : 'Choose a 4-digit PIN so only a grown-up can mark treats given.'
            }
            onSuccess={(pin) => {
              if (!treatGoal.pin) updateTreatGoal({ pin });
              claimDailyTreat();
              setAskPin(false);
              sfx('win');
            }}
            onCancel={() => setAskPin(false)}
          />
        )}
      </>
    );
  }

  // Filling jar state
  const visibleStars = Math.min(8, Math.max(0, Math.round((shownStars / Math.max(1, treatGoal.target)) * 8)));

  return (
    <button
      type="button"
      className="treat-card is-filling"
      onClick={announce}
      aria-label={`Treat jar: ${daily.stars} of ${treatGoal.target} stars today. ${remaining} more stars to your ${label}.`}
    >
      <span className="treat-jar-art" aria-hidden style={{ '--fill': `${pct}%` } as CSSProperties}>
        <span className="treat-jar-lid">
          <span className="treat-jar-badge">{icon}</span>
        </span>
        <span className="treat-jar-glass">
          <span className="treat-jar-fill" />
          <span className="treat-jar-stars">
            {Array.from({ length: visibleStars }, (_, i) => (
              <span key={i} className="treat-jar-star">
                ★
              </span>
            ))}
          </span>
        </span>
      </span>

      <span className="treat-info">
        <span className="treat-headline">
          <span aria-hidden>{icon}</span>{' '}
          <span>
            {daily.stars} / {treatGoal.target} stars today
          </span>
        </span>
        <span className="treat-track" aria-hidden>
          <span className="treat-track-fill" style={{ width: `${pct}%` }} />
        </span>
        <span className="treat-sub">
          {daily.stars === 0
            ? `Earn ${treatGoal.target} ⭐ today for ${label}!`
            : `${remaining} more ${remaining === 1 ? 'star' : 'stars'} to your ${label}!`}
        </span>
      </span>
    </button>
  );
}
