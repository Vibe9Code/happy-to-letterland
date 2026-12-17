import type { CSSProperties } from 'react';
import { GameShell } from '../components/GameShell';
import { sfx, speak } from '../engine/audio';
import { resolveWord } from '../engine/chunker';
import { useActiveList } from '../engine/lists';
import { CRITTERS, STARS_PER_CRITTER, useProgress, wordStatus, type WordProgress } from '../engine/progress';
import './Garden.css';

const BLOOMS = ['🌸', '🌻', '🌷', '🌼', '🌺'];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

function plantFor(id: string, p: WordProgress | undefined): { emoji: string; scale: number; stage: string } {
  const status = wordStatus(id);
  if (status === 'mastered') return { emoji: BLOOMS[hash(id) % BLOOMS.length], scale: 1.25, stage: 'bloom' };
  if (status === 'new' || !p) return { emoji: '🌰', scale: 0.8, stage: 'seed' };
  // Growing: sprout → leafy bud as the Leitner box rises.
  const box = p.box;
  return { emoji: box >= 3 ? '🌿' : '🌱', scale: 0.85 + box * 0.08, stage: 'growing' };
}

/** The child's garden: one plant per word, plus critters unlocked with seeds. */
export function Garden({ onExit }: { onExit: () => void }) {
  const state = useProgress();
  const { list } = useActiveList();

  // This week's words first (even if never played), then everything else she has practised.
  const ids: string[] = [];
  for (const id of [...list.words, ...Object.keys(state.words)]) if (!ids.includes(id)) ids.push(id);

  const plants = ids.map((id) => {
    const entry = resolveWord(id);
    return { id, entry, ...plantFor(id, state.words[id]) };
  });

  const allFound = state.critters.length >= CRITTERS.length;
  const nextIn = Math.max(1, (state.critters.length + 1) * STARS_PER_CRITTER - state.stars);

  return (
    <GameShell title="My Garden" emoji="🌻" onExit={onExit}>
      <div className="garden">
        <div className="garden-sky">
          <span className="garden-sun" aria-hidden>
            ☀️
          </span>
          <div className="garden-stats">
            <span className="garden-chip">⭐ {state.stars} stars</span>
            <span className="garden-chip">{allFound ? 'You found every friend! 🎉' : `Next friend in ${nextIn} 🌱`}</span>
          </div>
          {state.critters.map((c, i) => {
            const h = hash(c + i);
            const style = {
              '--x': `${6 + (h % 80)}%`,
              '--y': `${18 + ((h >> 8) % 55)}%`,
              '--dur': `${5 + (h % 5)}s`,
              '--delay': `${-((h >> 4) % 6)}s`,
            } as CSSProperties;
            return (
              <button
                key={`${c}-${i}`}
                className={`garden-critter ${i % 2 ? 'alt' : ''}`}
                style={style}
                aria-label="Garden friend"
                onClick={() => sfx('pop')}
              >
                {c}
              </button>
            );
          })}
        </div>

        <div className="garden-bed">
          {plants.length === 0 && <p className="garden-empty">Play a game to plant your first seed!</p>}
          {plants.map((p) => (
            <button
              key={p.id}
              className={`garden-plant ${p.stage}`}
              onClick={() => {
                sfx('tap');
                speak(p.entry.word);
              }}
              aria-label={p.entry.word}
            >
              <span className="garden-plant-emoji" style={{ transform: `scale(${p.scale})` }} aria-hidden>
                {p.emoji}
              </span>
              <span className="garden-plant-word">{p.entry.word}</span>
            </button>
          ))}
        </div>
      </div>
    </GameShell>
  );
}
