import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { GameShell } from '../components/GameShell';
import type { Mood } from '../components/Friend';
import { HeartWord } from '../components/HeartWord';
import { PATTERNS } from '../data/patterns';
import { sfx, speak, stopSpeech } from '../engine/audio';
import { chunkChoices } from '../engine/chunker';
import { recordResult } from '../engine/progress';
import type { GameProps, WordEntry } from '../types';
import { GAME_META } from './meta';
import './MissingChunk.css';

/**
 * Missing Letters — one simple question every round:
 * see the picture, hear the word, pick the letters that fill the gap (3 big choices).
 */

const GAME_ID = 'missing-chunk';
const META = GAME_META[GAME_ID];
const QUESTION = 'Which letters are missing?';

/** setTimeout that is cleared automatically on unmount (no state updates after unmount). */
function useLater() {
  const timers = useRef<number[]>([]);
  useEffect(() => {
    const list = timers;
    return () => {
      list.current.forEach((t) => window.clearTimeout(t));
      list.current = [];
    };
  }, []);
  return useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);
}

/** "c, o, i, n. coin!" */
function spellThenSay(word: string): void {
  speak(`${word.split('').join(', ')}. ${word}!`, { rate: 0.75 });
}

export function MissingChunk({ words, onFinish, onExit }: GameProps) {
  const [idx, setIdx] = useState(0);
  const [mood, setMood] = useState<Mood>('happy');
  const firstTryCount = useRef(0);
  const finished = useRef(false);

  // Stop any speech when leaving the game.
  useEffect(() => () => stopSpeech(), []);

  if (words.length === 0) {
    return (
      <GameShell title={META.title} color={META.color} friend={META.friend} friendMood="think" prompt="No words yet!" onExit={onExit}>
        <div className="coach">Ask a grown-up to add this week's words.</div>
        <button className="big-button next" onClick={onExit}>
          Home
        </button>
      </GameShell>
    );
  }

  const current = Math.min(idx, words.length - 1);
  const entry = words[current];

  const handleDone = (firstTry: boolean) => {
    if (finished.current) return;
    if (firstTry) firstTryCount.current += 1;
    if (current + 1 >= words.length) {
      finished.current = true;
      onFinish({ correct: firstTryCount.current, total: words.length });
    } else {
      setMood('happy');
      setIdx(current + 1);
    }
  };

  return (
    <GameShell
      title={META.title}
      color={META.color}
      friend={META.friend}
      friendMood={mood}
      prompt={QUESTION}
      progress={{ current, total: words.length }}
      onExit={onExit}
      onReplay={() => speak(entry.word, { rate: 0.75 })}
    >
      <Round key={current} entry={entry} onMood={setMood} onDone={handleDone} />
    </GameShell>
  );
}

interface RoundProps {
  entry: WordEntry;
  onMood: (mood: Mood) => void;
  onDone: (firstTry: boolean) => void;
}

function Round({ entry, onMood, onDone }: RoundProps) {
  const [choices] = useState(() => chunkChoices(entry, 3));
  const [tried, setTried] = useState<string[]>([]);
  const [wobble, setWobble] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);
  const [showWord, setShowWord] = useState(false);
  const [coach, setCoach] = useState<string | null>(null);
  /** Offset from the slot to the tapped tile, so the letters fly from the tile into the gap. */
  const [fly, setFly] = useState<{ x: number; y: number } | null>(null);
  const slotRef = useRef<HTMLSpanElement>(null);
  const firstTry = useRef(true);
  const advanced = useRef(false);
  const later = useLater();
  const answer = entry.teachChunks[entry.heartChunk];
  const pattern = PATTERNS[entry.pattern];

  // Say just the word when the round starts (slowly, twice), so she knows what she is spelling.
  useEffect(() => {
    const t = window.setTimeout(() => speak(`${entry.word}. ${entry.word}.`, { rate: 0.75 }), 300);
    return () => window.clearTimeout(t);
  }, [entry]);

  const tap = (choice: string, e: MouseEvent<HTMLButtonElement>) => {
    if (solved || tried.includes(choice)) return;
    if (choice === answer) {
      const correct = tried.length === 0;
      firstTry.current = correct;
      recordResult({ wordId: entry.id, game: GAME_ID, kind: 'practice', correct, answer: tried[0] });
      const from = e.currentTarget.getBoundingClientRect();
      const to = slotRef.current?.getBoundingClientRect();
      if (to) {
        setFly({
          x: from.left + from.width / 2 - (to.left + to.width / 2),
          y: from.top + from.height / 2 - (to.top + to.height / 2),
        });
      }
      setSolved(true);
      onMood('cheer');
      sfx('correct');
      setCoach(correct ? 'Yes! 🎉' : 'You got it! 🎉');
      spellThenSay(entry.word);
      later(() => setShowWord(true), 900);
      return;
    }
    sfx('wrong');
    onMood('think');
    const nextTried = [...tried, choice];
    setTried(nextTried);
    setWobble(choice);
    later(() => setWobble((w) => (w === choice ? null : w)), 450);
    if (nextTried.length === 1) {
      setCoach(`Try again! ${pattern.hint}`);
      speak(`Try again! ${pattern.hintSay} ${entry.word}.`);
    } else {
      setCoach('Tap the glowing one!');
      speak('Tap the glowing one!');
    }
  };

  const next = () => {
    if (advanced.current) return;
    advanced.current = true;
    sfx('tap');
    onDone(firstTry.current);
  };

  const flyStyle = fly ? ({ '--fx': `${fly.x}px`, '--fy': `${fly.y}px` } as CSSProperties) : undefined;

  return (
    <div className="mc-round">
      <div className="play-panel mc-panel">
        <button className="mc-picture anim-bounce" onClick={() => speak(entry.word, { rate: 0.75 })} aria-label={`Hear the word again`}>
          {entry.emoji}
        </button>

        <div className="mc-word-zone">
          {showWord ? (
            <div className="mc-heartword anim-pop">
              <HeartWord entry={entry} size="xl" />
            </div>
          ) : (
            <div className="mc-word" aria-label="word with a missing part">
              {entry.teachChunks.map((c, i) =>
                i === entry.heartChunk ? (
                  <span key="slot" ref={slotRef} className={solved ? 'mc-block mc-slot filled' : 'mc-block mc-slot'}>
                    {solved ? (
                      <span className="mc-fly" style={flyStyle}>
                        {answer}
                      </span>
                    ) : (
                      <span className="mc-q">?</span>
                    )}
                  </span>
                ) : (
                  <span key={i} className="mc-block">
                    {c}
                  </span>
                ),
              )}
            </div>
          )}
        </div>

        <div className="mc-coach-zone">
          {coach && (
            <div key={coach} className={solved ? 'coach good anim-pop' : 'coach anim-pop'}>
              {coach}
            </div>
          )}
        </div>
      </div>

      <div className="answer-row mc-answers">
        {showWord ? (
          <button className="big-button next mc-next anim-pop" onClick={next}>
            Next ➜
          </button>
        ) : (
          choices.map((c) => {
            const isTried = tried.includes(c);
            const cls = ['choice', 'mc-choice'];
            if (isTried) cls.push('tried');
            if (wobble === c) cls.push('anim-wobble');
            if (solved && c === answer) cls.push('mc-flown');
            if (!solved && tried.length >= 2 && c === answer) cls.push('mc-hint');
            return (
              <button key={c} className={cls.join(' ')} disabled={isTried || solved} onClick={(e) => tap(c, e)}>
                {c}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
