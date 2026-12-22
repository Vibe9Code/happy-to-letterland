import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Friend } from '../components/Friend';
import { TopBar } from '../components/TopBar';
import { friendName } from '../data/friends';
import { SPARK_TABS, SPARKS, type SparkTab } from '../data/sentenceGames';
import { sfx, speak, stopSpeech } from '../engine/audio';
import { awardStars, getState, MAX_PLAYS_PER_GAME_PER_DAY, splitTreat, todayDaily, type AwardOutcome } from '../engine/progress';
import { letters } from '../games/shared';
import './BookBuddy.css';

/**
 * Book Buddy — "Do 1 Book Page with Pip!" A 5-minute sand timer and a growing block tower keep her
 * company while she does a real workbook page. When it is done, a grown-up holds the high-five pad
 * for 2 seconds to give +3 ⭐ (the hold keeps it a grown-up's decision).
 * 🎲 Silly Idea Spark: for open writing questions (because / so / if / WH / weather diary) a dice rolls a
 * picture + sentence STARTER and 2–3 helper words she can tap to hear spelled — never a whole sentence to copy.
 */

const PAGE_MS = 5 * 60 * 1000;
const HOLD_MS = 2000;
const BLOCKS = 10;
const BLOCK_COLORS = ['#e2363c', '#ff8a1f', '#ffc928', '#22b35a', '#2f8cff', '#8a4dff', '#ff5fae', '#2ec4b6', '#ff6b6b', '#5fd47a'];

type Phase = 'intro' | 'timing' | 'high-five' | 'done';

function mmss(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function BookBuddy({ onExit }: { onExit: () => void }) {
  const [phase, setPhase] = useState<Phase>('intro');
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hold, setHold] = useState(0);
  const [outcome, setOutcome] = useState<AwardOutcome | null>(null);
  const startRef = useRef(0);
  const bankRef = useRef(0);
  const holdStart = useRef<number | null>(null);
  const awarded = useRef(false);
  const pip = friendName('pip');

  useEffect(() => {
    const t = window.setTimeout(() => speak(`Let's do one book page together! I'll keep the time.`), 400);
    return () => {
      window.clearTimeout(t);
      stopSpeech();
    };
  }, []);

  // Timer: based on timestamps, so it stays right if the tab sleeps.
  useEffect(() => {
    if (phase !== 'timing' || paused) return;
    startRef.current = Date.now();
    const id = window.setInterval(() => {
      const e = bankRef.current + Date.now() - startRef.current;
      setElapsed(e);
      if (e >= PAGE_MS) {
        bankRef.current = PAGE_MS;
        setPhase('high-five');
        sfx('win');
        speak('Time is up! Great work! Ask a grown-up for a high five!');
      }
    }, 250);
    return () => {
      window.clearInterval(id);
      bankRef.current = Math.min(PAGE_MS, bankRef.current + Date.now() - startRef.current);
    };
  }, [phase, paused]);

  // A new tower block every 30 seconds
  const blocks = Math.min(BLOCKS, Math.floor((elapsed / PAGE_MS) * BLOCKS));
  const prevBlocks = useRef(0);
  useEffect(() => {
    if (blocks > prevBlocks.current) sfx('pop');
    prevBlocks.current = blocks;
  }, [blocks]);

  // High-five hold
  useEffect(() => {
    if (phase !== 'high-five') return;
    let raf = 0;
    const tick = () => {
      if (holdStart.current !== null) {
        const k = Math.min(1, (performance.now() - holdStart.current) / HOLD_MS);
        setHold(k);
        if (k >= 1 && !awarded.current) {
          awarded.current = true;
          holdStart.current = null;
          const res = awardStars(3, 'book-buddy');
          setOutcome(res);
          sfx('win');
          const { treatGoal } = getState();
          const daily = todayDaily();
          const { speech } = splitTreat(treatGoal.treat);
          let treatLine = '';
          if (treatGoal.enabled && !daily.claimed) {
            if (res.justReachedGoal) treatLine = ` You did it! You earned ${speech}! Go show a grown-up!`;
            else if (daily.stars < treatGoal.target) {
              const left = treatGoal.target - daily.stars;
              treatLine = res.capped
                ? ' Try a different game to fill your treat jar!'
                : ` ${left} more ${left === 1 ? 'star' : 'stars'} to your ${speech}!`;
            }
          }
          speak(`High five! Three stars! You did a whole book page with ${pip}!${treatLine}`);
          setPhase('done');
          return;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, pip]);

  const startHold = () => {
    holdStart.current = performance.now();
    sfx('tap');
  };
  const endHold = () => {
    holdStart.current = null;
    if (!awarded.current) setHold(0);
  };

  const left = PAGE_MS - elapsed;
  const sand = Math.min(1, elapsed / PAGE_MS);

  return (
    <div className="book-buddy" style={{ '--game-color': '#9be88f' } as CSSProperties}>
      <TopBar title="Book Buddy" color="#9be88f" onHome={onExit} />
      <main className="bb-main">
        {phase === 'intro' && (
          <div className="bb-card anim-pop">
            <div className="bb-friend">
              <Friend id="pip" mood="happy" />
            </div>
            <h2>📖 Do 1 Book Page with {pip}!</h2>
            <p className="bb-sub">Get your Phonics book and a pencil. {pip} keeps the time for 5 minutes.</p>
            <button
              className="big-button next bb-go"
              onClick={() => {
                sfx('tap');
                speak('Ready, set, go! Do your best writing!');
                setPhase('timing');
              }}
            >
              ⏳ Start the timer
            </button>
            <IdeaSpark />
          </div>
        )}

        {phase === 'timing' && (
          <div className="bb-timer-wrap">
            <div className="bb-scene">
              <div className="bb-hourglass" style={{ '--sand': sand } as CSSProperties} aria-hidden>
                <span className="bb-glass top">
                  <i />
                </span>
                <span className="bb-glass bottom">
                  <i />
                </span>
                {!paused && <span className="bb-stream" />}
              </div>
              <div className="bb-tower" aria-label={`${blocks} of ${BLOCKS} blocks`}>
                {Array.from({ length: blocks }, (_, i) => (
                  <span key={i} className="bb-block" style={{ background: BLOCK_COLORS[i] }} />
                ))}
                <span className="bb-pip">
                  <Friend id="pip" mood={paused ? 'think' : 'happy'} />
                </span>
              </div>
            </div>
            <div className="bb-time" aria-live="off">
              {mmss(left)}
            </div>
            <div className="bb-actions">
              <button className="big-button" onClick={() => setPaused((p) => !p)}>
                {paused ? '▶ Keep going' : '⏸ Pause'}
              </button>
              <button
                className="big-button again"
                disabled={elapsed < 60_000}
                onClick={() => {
                  sfx('chime');
                  speak('All done? Ask a grown-up for a high five!');
                  setPhase('high-five');
                }}
              >
                ✅ I finished my page!
              </button>
            </div>
            <IdeaSpark />
          </div>
        )}

        {phase === 'high-five' && (
          <div className="bb-card anim-pop">
            <h2>🙌 Grown-up high five!</h2>
            <p className="bb-sub">Grown-up: check the page, then press and hold the hand for 2 seconds.</p>
            <button
              className="bb-hand"
              style={{ '--hold': hold } as CSSProperties}
              onPointerDown={startHold}
              onPointerUp={endHold}
              onPointerLeave={endHold}
              onPointerCancel={endHold}
              onContextMenu={(e) => e.preventDefault()}
              aria-label="Grown-up: hold for 2 seconds"
            >
              <span aria-hidden>🖐️</span>
            </button>
            <button className="big-button home" onClick={onExit}>
              Not now
            </button>
          </div>
        )}

        {phase === 'done' && (() => {
          const { treatGoal } = getState();
          const daily = todayDaily();
          const treat = splitTreat(treatGoal.treat);
          const remaining = Math.max(0, treatGoal.target - daily.stars);
          return (
            <div className="bb-card anim-pop">
              <div className="bb-friend">
                <Friend id="pip" mood="cheer" />
              </div>
              <div className="bb-stars" aria-label="3 stars">
                <span>★</span>
                <span>★</span>
                <span>★</span>
              </div>
              <h2>Book page done! +3 ⭐</h2>
              {treatGoal.enabled && outcome && !daily.claimed && (
                outcome.justReachedGoal || daily.stars >= treatGoal.target ? (
                  <div className="result-treat is-won" role="status">
                    <span className="result-treat-emoji" aria-hidden>
                      {treat.icon}
                    </span>
                    <strong>🎉 You did it! You earned {treat.label}!</strong>
                    <span>Go show a grown-up!</span>
                  </div>
                ) : outcome.capped ? (
                  <div className="result-treat is-cap" role="status">
                    <span>
                      {treat.icon} {daily.stars} / {treatGoal.target} stars today · Book Buddy counted {MAX_PLAYS_PER_GAME_PER_DAY} times today — try a game for your treat jar!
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
              <button className="big-button next bb-go" onClick={onExit}>
                Home
              </button>
            </div>
          );
        })()}
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------ 🎲 Silly Idea Spark */

function IdeaSpark() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<SparkTab>('because');
  const [idx, setIdx] = useState<number | null>(null);
  const [rolling, setRolling] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const list = SPARKS[tab];
  const spark = idx !== null ? list[idx % list.length] : null;

  const roll = (t = tab) => {
    const l = SPARKS[t];
    sfx('boing');
    setRolling(true);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setRolling(false);
      setIdx((prev) => {
        let n = Math.floor(Math.random() * l.length);
        if (prev !== null && l.length > 1 && n === prev % l.length) n = (n + 1) % l.length;
        speak(`${l[n].starter.replace(/…/g, '...')} What happens next? You decide!`);
        return n;
      });
    }, 550);
  };

  if (!open) {
    return (
      <button
        className="bb-spark-open"
        onClick={() => {
          sfx('tap');
          setOpen(true);
          roll();
        }}
      >
        🎲 Need a sentence idea?
      </button>
    );
  }

  return (
    <section className="bb-spark anim-pop" aria-label="Sentence idea helper">
      <div className="bb-spark-head">
        <h3>🎲 Silly Idea Spark</h3>
        <button className="bb-spark-close" onClick={() => setOpen(false)} aria-label="Close the idea helper">
          ✕
        </button>
      </div>
      <div className="bb-spark-tabs" role="tablist">
        {SPARK_TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            className={tab === t.id ? 'bb-spark-tab is-on' : 'bb-spark-tab'}
            onClick={() => {
              setTab(t.id);
              setIdx(null);
              roll(t.id);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className={`bb-spark-card${rolling ? ' is-rolling' : ''}`}>
        {rolling || !spark ? (
          <span className="bb-spark-dice" aria-hidden>
            🎲
          </span>
        ) : (
          <>
            <span className="bb-spark-pic" aria-hidden>
              {spark.pic}
            </span>
            <button className="bb-spark-starter" onClick={() => speak(spark.starter.replace(/…/g, '...'))}>
              {spark.starter}
            </button>
            <div className="bb-spark-chips">
              {spark.chips.map((c) => (
                <button
                  key={c}
                  className="bb-spark-chip"
                  onClick={() => {
                    sfx('tap');
                    speak(`${c}. ${letters(c)}.`);
                  }}
                >
                  {c}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      <button className="big-button next bb-spark-roll" onClick={() => roll()} disabled={rolling}>
        🎲 New idea!
      </button>
      <p className="bb-spark-note">Say your own idea out loud, then write it in your book!</p>
    </section>
  );
}
