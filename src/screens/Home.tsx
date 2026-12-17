import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { BlockLogo } from '../components/Decor';
import { Friend } from '../components/Friend';
import { HeartWord } from '../components/HeartWord';
import { TopBar } from '../components/TopBar';
import { FRIEND_ORDER, friendLine, friendName, GAME_FRIEND, type FriendId } from '../data/friends';
import { familyOf } from '../data/words';
import { sfx, speak } from '../engine/audio';
import { daysUntil, useActiveList } from '../engine/lists';
import { STARS_PER_CRITTER, useProgress, wordStatus } from '../engine/progress';
import { GAME_META, GAME_ORDER, QUEST_SEQUENCE, type GameId } from '../games/meta';
import type { Route } from '../routes';
import './Home.css';

function countdownLabel(days: number | null): string | null {
  if (days === null || days < 0) return null;
  if (days === 0) return 'Spelling test today!';
  if (days === 1) return 'Spelling test tomorrow';
  return `Spelling test in ${days} days`;
}

/** Child-facing home (Numberblocks layout): logo, friends, Star Quest, game cards, garden, this week's words. */
export function Home({ navigate }: { navigate: (r: Route) => void }) {
  const state = useProgress();
  const { list, entries } = useActiveList();
  const name = state.settings.childName.trim();
  const countdown = countdownLabel(daysUntil(list.dictationDate));

  // Unique entries (a list might repeat a word).
  const seen = new Set<string>();
  const weekWords = entries.filter((e) => (seen.has(e.id) ? false : (seen.add(e.id), true)));

  const openGame = (id: GameId) => {
    sfx('tap');
    speak(GAME_META[id].intro);
    navigate({ name: 'game', game: id });
  };

  const nextFriendIn = Math.max(1, (state.critters.length + 1) * STARS_PER_CRITTER - state.stars);

  return (
    <div className="home-screen">
      <TopBar />
      <main className="home-inner">
        <BlockLogo text="Happy Spelling" />
        <p className="home-tagline">Listen, spell &amp; play with words!</p>

        <div className="home-chips">
          {name && <span className="home-chip hi">👋 Hi, {name}!</span>}
          {countdown && <span className="home-chip countdown">📝 {countdown}</span>}
          {!name && (
            <button className="home-chip setup" onClick={() => navigate({ name: 'parent' })}>
              Grown-ups: tap here to set up
            </button>
          )}
        </div>

        <FriendBand />

        <button
          className="home-quest"
          onClick={() => {
            sfx('chime');
            speak("Today's Star Quest! Let's go!");
            navigate({ name: 'quest' });
          }}
        >
          <span className="home-quest-star" aria-hidden>
            ⭐
          </span>
          <span className="home-quest-text">
            <span className="home-quest-title">Today's Star Quest</span>
            <span className="home-quest-sub">
              {QUEST_SEQUENCE.length} games · about 5 minutes
            </span>
            <span className="home-quest-steps" aria-hidden>
              {QUEST_SEQUENCE.map((id) => (
                <span key={id} className="home-quest-step" style={{ background: GAME_META[id].color }}>
                  {GAME_META[id].emoji}
                </span>
              ))}
            </span>
          </span>
          <span className="home-quest-go" aria-hidden>
            Go ▶
          </span>
          <span className="home-quest-friend" aria-hidden>
            <Friend id={GAME_FRIEND.quest} mood="cheer" />
          </span>
        </button>

        <h2 className="home-heading">🔤 Word games</h2>
        <div className="home-grid">
          {GAME_ORDER.map((id, i) => {
            const meta = GAME_META[id];
            const best = state.best[id];
            return (
              <button
                key={id}
                className="home-card"
                style={{ '--card-color': meta.color, animationDelay: `${i * 0.06}s` } as CSSProperties}
                onClick={() => openGame(id)}
                aria-label={`${meta.title}. ${meta.description}`}
              >
                <span className="home-card-art" aria-hidden>
                  <span className="home-art">{ART[id]}</span>
                  <span className="home-card-friend">
                    <Friend id={meta.friend} />
                  </span>
                </span>
                <span className="home-card-text">
                  <span className="home-card-title">{meta.title}</span>
                  <span className="home-card-desc">{meta.description}</span>
                  <MiniStars best={best} />
                </span>
                {best === undefined && <span className="home-new">NEW</span>}
              </button>
            );
          })}
        </div>

        <div className="home-row">
          <button
            className="home-card garden"
            style={{ '--card-color': '#9be88f', animationDelay: '0.24s' } as CSSProperties}
            onClick={() => {
              sfx('tap');
              speak('My garden');
              navigate({ name: 'garden' });
            }}
          >
            <span className="home-card-art" aria-hidden>
              <span className="home-art art-garden">
                <span className="art-hill" />
                <span className="art-flower f1">🌷</span>
                <span className="art-flower f2">🌻</span>
                <span className="art-flower f3">🌱</span>
                <span className="art-flower f4">🌸</span>
                <span className="art-bee">{state.critters[state.critters.length - 1] ?? '🐝'}</span>
              </span>
              <span className="home-card-friend">
                <Friend id={GAME_FRIEND.garden} />
              </span>
            </span>
            <span className="home-card-text">
              <span className="home-card-title">🌻 My Garden</span>
              <span className="home-card-desc">
                ⭐ {state.stars} {state.stars === 1 ? 'star' : 'stars'} · {state.critters.length}{' '}
                {state.critters.length === 1 ? 'friend' : 'friends'}
              </span>
              <span className="home-card-progress">Next friend in {nextFriendIn} ⭐</span>
            </span>
          </button>

          {weekWords.length > 0 && (
            <section className="home-words" aria-label="This week's words">
              <h2 className="home-words-title">
                <span aria-hidden>📚</span> {list.title || "This week's words"}
              </h2>
              <div className="home-word-chips">
                {weekWords.map((e) => {
                  const status = wordStatus(e.id);
                  return (
                    <button
                      key={e.id}
                      className={`home-word ${status}`}
                      onClick={() => {
                        sfx('tap');
                        speak(e.word);
                      }}
                      aria-label={`${e.word}, ${status}`}
                    >
                      <HeartWord entry={e} size="md" />
                      {status === 'mastered' && (
                        <span className="home-word-tick" aria-hidden>
                          ✓
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="home-legend" aria-hidden>
                <span className="home-legend-item new">new</span>
                <span className="home-legend-item growing">growing</span>
                <span className="home-legend-item mastered">✓ learned</span>
              </div>
            </section>
          )}

          {state.settings.familyWords && weekWords.some((e) => familyOf(e).length > 0) && (
            <section className="home-words home-family" aria-label="More words like these">
              <h2 className="home-words-title">
                <span aria-hidden>🌱</span> More words like these
              </h2>
              <p className="home-family-note">The games mix these in too. Tap a word to hear it.</p>
              {weekWords.map((e) => {
                const homework = new Set(weekWords.map((w) => w.id));
                const family = familyOf(e).filter((f) => !homework.has(f.id));
                if (family.length === 0) return null;
                return (
                  <div key={e.id} className="home-family-row">
                    <button
                      className="home-family-key"
                      onClick={() => {
                        sfx('tap');
                        speak(e.word);
                      }}
                    >
                      <span aria-hidden>{e.emoji}</span> <HeartWord entry={e} size="md" />
                    </button>
                    <div className="home-family-words">
                      {family.map((f) => (
                        <button
                          key={f.id}
                          className="home-family-word"
                          onClick={() => {
                            sfx('tap');
                            speak(`${f.word}. ${f.sentence}`);
                          }}
                          aria-label={f.word}
                        >
                          <span aria-hidden>{f.emoji}</span> <HeartWord entry={f} size="md" />
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </section>
          )}
        </div>

        <button className="home-grownups" onClick={() => navigate({ name: 'parent' })} aria-label="Grown-ups area">
          🔒 Grown-ups
        </button>
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function MiniStars({ best }: { best: number | undefined }) {
  const n = best ?? 0;
  return (
    <span className="home-card-progress" aria-label={best === undefined ? 'Not played yet' : `Best ${n} of 3 stars`}>
      <span className="home-mini-stars" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className={i < n ? 'home-mini-star is-on' : 'home-mini-star'}>
            ★
          </span>
        ))}
      </span>
      {best === undefined ? 'not played yet' : 'best'}
    </span>
  );
}

/** The four friends: tap one to hear hello (they cheer for a moment). */
function FriendBand() {
  const [cheering, setCheering] = useState<FriendId | null>(null);
  const timer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const tap = (id: FriendId) => {
    sfx('pop');
    speak(friendLine(id));
    setCheering(id);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setCheering(null);
    }, 1600);
  };

  return (
    <div className="home-friends">
      {FRIEND_ORDER.map((id, i) => (
        <button
          key={id}
          className={cheering === id ? 'home-pal is-cheering' : 'home-pal'}
          style={{ animationDelay: `${-i * 0.7}s` }}
          onClick={() => tap(id)}
          aria-label={`Say hello to ${friendName(id)}`}
        >
          <span className="home-pal-art">
            <Friend id={id} mood={cheering === id ? 'cheer' : 'happy'} />
          </span>
          <span className="home-pal-name">{friendName(id)}</span>
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Card illustrations (letter blocks, Numberblocks card-art style)     */
/* ------------------------------------------------------------------ */

function Block({ ch, c, heart, className }: { ch: string; c: string; heart?: boolean; className?: string }) {
  return (
    <span
      className={`art-block${heart ? ' heart' : ''}${className ? ` ${className}` : ''}`}
      style={{ '--c': c } as CSSProperties}
    >
      {ch}
    </span>
  );
}

const ART: Record<GameId, ReactNode> = {
  'missing-chunk': (
    <span className="art-chunk">
      <Block ch="c" c="#e2363c" />
      <span className="art-gap">?</span>
      <Block ch="n" c="#2f8cff" />
      <svg className="art-magnifier" viewBox="0 0 64 64">
        <circle cx="26" cy="26" r="17" fill="rgba(255,255,255,0.55)" stroke="#172033" strokeWidth="6" />
        <path d="M19 19a10 10 0 0 1 10-4" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        <path d="M39 39l15 15" stroke="#8a4dff" strokeWidth="9" strokeLinecap="round" />
        <path d="M39 39l15 15" stroke="#172033" strokeWidth="3" strokeLinecap="round" opacity="0.25" />
      </svg>
    </span>
  ),
  'word-builder': (
    <span className="art-build">
      <Block ch="c" c="#22b35a" />
      <Block ch="oi" c="#ffc928" heart className="art-build-drop" />
      <Block ch="n" c="#2f8cff" />
    </span>
  ),
  'spell-it': (
    <span className="art-spell">
      <Block ch="h" c="#e2363c" className="drop d1" />
      <Block ch="ea" c="#ffc928" heart className="drop d2" />
      <Block ch="d" c="#2f8cff" className="drop d3" />
      <svg className="art-bowl" viewBox="0 0 120 50">
        <path d="M6 8h108c0 22-22 38-54 38S6 30 6 8z" fill="#fff" stroke="#172033" strokeWidth="4" strokeLinejoin="round" />
        <path d="M18 16c4 12 18 20 34 22" fill="none" stroke="#2f8cff" strokeWidth="4" strokeLinecap="round" opacity="0.35" />
        <rect x="2" y="4" width="116" height="8" rx="4" fill="#ff8a1f" stroke="#172033" strokeWidth="4" />
      </svg>
    </span>
  ),
  'write-it': (
    <span className="art-pencil">
      <span className="art-page">
        <span className="art-page-word">fall</span>
      </span>
      <svg className="art-pencil-svg" viewBox="0 0 40 120">
        <rect x="8" y="6" width="24" height="14" rx="4" fill="#ff8fae" stroke="#172033" strokeWidth="3" />
        <rect x="8" y="18" width="24" height="8" fill="#c9d3e0" stroke="#172033" strokeWidth="3" />
        <rect x="8" y="26" width="24" height="64" fill="#ffc928" stroke="#172033" strokeWidth="3" />
        <path d="M16 28v60" stroke="#ff8a1f" strokeWidth="3" />
        <path d="M8 90l12 24 12-24z" fill="#ffe2b8" stroke="#172033" strokeWidth="3" strokeLinejoin="round" />
        <path d="M16.5 107l3.5 7 3.5-7z" fill="#172033" />
      </svg>
    </span>
  ),
};
