import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Friend } from '../components/Friend';
import { TopBar } from '../components/TopBar';
import { friendName, GAME_FRIEND } from '../data/friends';
import { sfx, speak } from '../engine/audio';
import { resolveWord } from '../engine/chunker';
import { useActiveList } from '../engine/lists';
import { CRITTERS, STARS_PER_CRITTER, useProgress, wordStatus, type WordProgress } from '../engine/progress';
import './Garden.css';

const BLOOMS = ['🌸', '🌻', '🌷', '🌼', '🌺'];
const GARDEN_COLOR = '#9be88f';

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

function plantFor(id: string, p: WordProgress | undefined): { emoji: string; scale: number; stage: string } {
  const status = wordStatus(id);
  if (status === 'mastered') return { emoji: BLOOMS[hash(id) % BLOOMS.length], scale: 1.25, stage: 'bloom' };
  if (status === 'new' || !p) return { emoji: '🌰', scale: 0.7, stage: 'seed' };
  // Growing: sprout → leafy bud as the Leitner box rises.
  const box = p.box;
  return { emoji: box >= 3 ? '🌿' : '🌱', scale: 0.85 + box * 0.08, stage: 'growing' };
}

/** The child's garden: one plant per word, plus critters unlocked with stars. */
export function Garden({ onExit }: { onExit: () => void }) {
  const state = useProgress();
  const { list } = useActiveList();
  const [cheer, setCheer] = useState(false);
  const [hop, setHop] = useState<number | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
    },
    [],
  );
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  // This week's words first (even if never played), then everything else she has practised.
  const ids: string[] = [];
  for (const id of [...list.words, ...Object.keys(state.words)]) if (!ids.includes(id)) ids.push(id);

  const plants = ids.map((id) => {
    const entry = resolveWord(id);
    return { id, entry, ...plantFor(id, state.words[id]) };
  });

  const allFound = state.critters.length >= CRITTERS.length;
  const nextIn = Math.max(1, (state.critters.length + 1) * STARS_PER_CRITTER - state.stars);
  const helper = GAME_FRIEND.garden;

  return (
    <div className="garden-screen" style={{ '--game-color': GARDEN_COLOR } as CSSProperties}>
      <TopBar title="My Garden" color={GARDEN_COLOR} onHome={onExit} />
      <main className="garden-main">
        <div className="garden-stats">
          <span className="garden-chip">
            ⭐ {state.stars} {state.stars === 1 ? 'star' : 'stars'}
            <span className="garden-chip-sep">·</span>
            {allFound ? 'You found every friend! 🎉' : `next friend in ${nextIn} ⭐`}
          </span>
        </div>

        <div className="garden-scene">
          <div className="garden-sky">
            <span className="garden-sun" aria-hidden />
            <span className="garden-cloud" aria-hidden />
            {state.critters.length === 0 && (
              <p className="garden-hint">Earn {STARS_PER_CRITTER} ⭐ and a friend will visit your garden!</p>
            )}
            {state.critters.map((c, i) => {
              const h = hash(c + i);
              const style = {
                '--x': `${8 + (h % 78)}%`,
                '--y': `${10 + ((h >> 8) % 50)}%`,
                '--dur': `${5 + (h % 5)}s`,
                '--delay': `${-((h >> 4) % 6)}s`,
              } as CSSProperties;
              return (
                <button
                  key={`${c}-${i}`}
                  className={`garden-critter${i % 2 ? ' alt' : ''}`}
                  style={style}
                  aria-label="Garden friend"
                  onClick={() => {
                    sfx('pop');
                    setHop(i);
                    later(() => setHop((v) => (v === i ? null : v)), 700);
                  }}
                >
                  <span className={hop === i ? 'garden-critter-face hop' : 'garden-critter-face'}>{c}</span>
                </button>
              );
            })}
            <button
              className={cheer ? 'garden-helper is-cheering' : 'garden-helper'}
              aria-label={`${friendName(helper)}, the garden helper`}
              onClick={() => {
                sfx('pop');
                speak(`${friendName(helper)} loves your garden! Every word you practise helps it grow.`);
                setCheer(true);
                later(() => setCheer(false), 1600);
              }}
            >
              <Friend id={helper} mood={cheer ? 'cheer' : 'happy'} />
            </button>
          </div>

          <div className="garden-bed">
            {plants.length === 0 && <p className="garden-empty">Play a game to plant your first seed!</p>}
            {plants.map((p, i) => (
              <button
                key={p.id}
                className={`garden-plant ${p.stage}`}
                style={{ animationDelay: `${Math.min(i, 12) * 0.04}s` }}
                onClick={() => {
                  sfx('tap');
                  speak(p.entry.word);
                }}
                aria-label={p.entry.word}
              >
                <span className="garden-plant-stem">
                  <span className="garden-plant-emoji" style={{ '--s': p.scale } as CSSProperties} aria-hidden>
                    {p.emoji}
                  </span>
                </span>
                <span className="garden-soil" aria-hidden />
                <span className="garden-plant-word">{p.entry.word}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="garden-legend" aria-hidden>
          <span>🌰 new seed</span>
          <span>🌱 growing</span>
          <span>🌸 learned!</span>
        </div>
      </main>
    </div>
  );
}
