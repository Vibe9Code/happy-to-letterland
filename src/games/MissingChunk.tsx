import { useCallback, useEffect, useRef, useState } from 'react';
import { GameShell } from '../components/GameShell';
import { HeartWord } from '../components/HeartWord';
import { PATTERNS } from '../data/patterns';
import { WORD_BANK } from '../data/words';
import { sayWord, sfx, speak, stopSpeech } from '../engine/audio';
import { chunkChoices, shuffle } from '../engine/chunker';
import { recordResult } from '../engine/progress';
import type { GameProps, WordEntry } from '../types';
import './MissingChunk.css';

const GAME_ID = 'missing-chunk';
/** About 1 in 3 eligible rounds become a Word Family Ladder round. */
const LADDER_CHANCE = 1 / 3;
/** Extra onset tiles when a family has fewer than 4 members. Shown only as tiles, never inside a word. */
const PAD_ONSETS = ['b', 'c', 'd', 'f', 'h', 'm', 'p', 's', 't', 'w'];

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

/** Rule text for speech: drop the /slashes/ so TTS doesn't read "slash". */
function speakable(text: string): string {
  return text.replace(/\//g, '');
}

/** "c, o, i, n. coin!" */
function spellThenSay(word: string): void {
  speak(`${word.split('').join(', ')}. ${word}!`, { rate: 0.75 });
}

const onsetOf = (w: WordEntry) => w.teachChunks.slice(0, w.heartChunk).join('');
const rimeOf = (w: WordEntry) => w.teachChunks.slice(w.heartChunk).join('');

interface Ladder {
  /** Fixed, shown part starting with the heart chunk, e.g. ["all"] or ["i", "ld"] */
  rimeChunks: string[];
  choices: string[];
  answer: string;
}

/**
 * Word Family Ladder: needs >= 3 bank words with the same pattern, heart chunk and ending
 * (e.g. f/b/c/t/w + "all"), so every onset tile builds a word from the same family.
 */
function ladderFor(entry: WordEntry): Ladder | null {
  if (entry.pattern === 'custom' || entry.heartChunk < 1) return null;
  const heart = entry.teachChunks[entry.heartChunk];
  const rime = rimeOf(entry);
  const family = WORD_BANK.filter(
    (w) => w.pattern === entry.pattern && w.heartChunk >= 1 && w.teachChunks[w.heartChunk] === heart && rimeOf(w) === rime,
  );
  const onsets = [...new Set(family.map(onsetOf))];
  const answer = onsetOf(entry);
  if (onsets.length < 3 || !onsets.includes(answer)) return null;
  const decoys = shuffle(onsets.filter((o) => o !== answer));
  const pad = shuffle(PAD_ONSETS.filter((o) => !onsets.includes(o)));
  const wrong = [...decoys, ...pad].slice(0, 3);
  return { rimeChunks: entry.teachChunks.slice(entry.heartChunk), choices: shuffle([answer, ...wrong]), answer };
}

interface Setup {
  ladder: Ladder | null;
  answer: string;
  choices: string[];
}

function makeSetup(entry: WordEntry): Setup {
  const ladder = Math.random() < LADDER_CHANCE ? ladderFor(entry) : null;
  if (ladder) return { ladder, answer: ladder.answer, choices: ladder.choices };
  return { ladder: null, answer: entry.teachChunks[entry.heartChunk], choices: chunkChoices(entry) };
}

export function MissingChunk({ words, onFinish, onExit }: GameProps) {
  const [idx, setIdx] = useState(0);
  const firstTryCount = useRef(0);
  const finished = useRef(false);

  // Stop any speech when leaving the game.
  useEffect(() => () => stopSpeech(), []);

  if (words.length === 0) {
    return (
      <GameShell title="Missing Chunk" emoji="🔍" onExit={onExit}>
        <div className="coach">No words yet! Ask a grown-up to add this week's words.</div>
        <button className="big-btn primary" onClick={onExit}>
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
      setIdx(current + 1);
    }
  };

  return (
    <GameShell
      title="Missing Chunk"
      emoji="🔍"
      progress={{ current, total: words.length }}
      onExit={onExit}
      onReplay={() => sayWord(entry.word, entry.sentence)}
    >
      <Round key={current} entry={entry} onDone={handleDone} />
    </GameShell>
  );
}

function Round({ entry, onDone }: { entry: WordEntry; onDone: (firstTry: boolean) => void }) {
  const [setup] = useState(() => makeSetup(entry));
  const [tried, setTried] = useState<string[]>([]);
  const [wobble, setWobble] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);
  const [showWord, setShowWord] = useState(false);
  const [coach, setCoach] = useState<string | null>(null);
  const firstTry = useRef(true);
  const advanced = useRef(false);
  const later = useLater();
  const { ladder, answer, choices } = setup;

  // Say the word + sentence when the round starts. (StrictMode re-run just restarts the same speech.)
  useEffect(() => {
    sayWord(entry.word, entry.sentence);
  }, [entry]);

  const tap = (choice: string) => {
    if (solved || tried.includes(choice)) return;
    if (choice === answer) {
      const correct = tried.length === 0;
      firstTry.current = correct;
      recordResult({ wordId: entry.id, game: GAME_ID, kind: 'practice', correct, answer: tried[0] });
      setSolved(true);
      sfx('correct');
      setCoach(correct ? 'Yes! You found it!' : 'You got it!');
      spellThenSay(entry.word);
      later(() => setShowWord(true), 800);
      return;
    }
    sfx('wrong');
    const nextTried = [...tried, choice];
    setTried(nextTried);
    setWobble(choice);
    later(() => setWobble((w) => (w === choice ? null : w)), 450);
    if (nextTried.length === 1) {
      if (ladder) {
        setCoach('Listen to the start of the word.');
        speak(`Listen to the start of the word. ${entry.word}.`);
      } else {
        const rule = PATTERNS[entry.pattern].rule;
        setCoach(rule);
        speak(speakable(rule));
      }
    } else {
      setCoach('Look for the glowing one!');
      speak('Look for the glowing one!');
    }
  };

  const next = () => {
    if (advanced.current) return;
    advanced.current = true;
    sfx('tap');
    onDone(firstTry.current);
  };

  const slot = (
    <span key="slot" className={solved ? 'mc-slot filled anim-pop' : 'mc-slot'}>
      {solved ? answer : '?'}
    </span>
  );

  return (
    <div className="mc-round">
      <div className="mc-emoji anim-bounce" aria-hidden>
        {entry.emoji}
      </div>

      {!solved && (
        <div className="mc-prompt">{ladder ? 'Listen! Which letters start the word?' : 'Which heart letters are missing?'}</div>
      )}

      {showWord ? (
        <div className="anim-pop">
          <HeartWord entry={entry} size="xl" />
        </div>
      ) : (
        <div className="mc-word" aria-label="word with a missing part">
          {ladder ? (
            <>
              {slot}
              {ladder.rimeChunks.map((c, i) => (
                <span key={i} className={i === 0 ? 'mc-chunk heart' : 'mc-chunk'}>
                  {c}
                </span>
              ))}
            </>
          ) : (
            entry.teachChunks.map((c, i) =>
              i === entry.heartChunk ? (
                slot
              ) : (
                <span key={i} className="mc-chunk">
                  {c}
                </span>
              ),
            )
          )}
        </div>
      )}

      {coach && <div className={solved ? 'coach good anim-pop' : 'coach anim-pop'}>{coach}</div>}

      {!solved ? (
        <div className="mc-choices">
          {choices.map((c) => {
            const isTried = tried.includes(c);
            const cls = ['choice', 'mc-choice'];
            if (isTried) cls.push('tried');
            if (wobble === c) cls.push('anim-wobble');
            if (tried.length >= 2 && c === answer) cls.push('mc-hint');
            return (
              <button key={c} className={cls.join(' ')} disabled={isTried} onClick={() => tap(c)}>
                {c}
              </button>
            );
          })}
        </div>
      ) : (
        showWord && (
          <button className="big-btn primary mc-next anim-pop" onClick={next}>
            Next ➜
          </button>
        )
      )}
    </div>
  );
}
