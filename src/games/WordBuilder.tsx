import { useCallback, useEffect, useRef, useState } from 'react';
import { GameShell } from '../components/GameShell';
import type { Mood } from '../components/Friend';
import { HeartWord } from '../components/HeartWord';
import { PATTERNS } from '../data/patterns';
import { sfx, speak, stopSpeech } from '../engine/audio';
import { shuffle } from '../engine/chunker';
import { recordResult } from '../engine/progress';
import type { GameProps, WordEntry } from '../types';
import { GAME_META } from './meta';
import './WordBuilder.css';

/**
 * Word Builder — hear the word, see the picture, tap the letter blocks in order to build it.
 * The tricky "heart" letters come as ONE gold block (o+i stuck together), so she learns that
 * coin needs both letters. One extra block is the spelling she tends to use instead (e.g. "o").
 * One empty box per letter shows how many letters the word has.
 */

const GAME_ID = 'word-builder';
const META = GAME_META[GAME_ID];
const QUESTION = 'Build the word you hear!';

interface Tile {
  id: number;
  text: string;
  heart: boolean;
  extra: boolean;
}

interface Piece {
  text: string;
  heart: boolean;
}

/** The blocks in word order: heart chunk stays whole, every other letter is its own block. */
function piecesOf(entry: WordEntry): Piece[] {
  const out: Piece[] = [];
  entry.teachChunks.forEach((chunk, i) => {
    if (i === entry.heartChunk) out.push({ text: chunk, heart: true });
    else for (const ch of chunk) out.push({ text: ch, heart: false });
  });
  return out;
}

function makeTiles(entry: WordEntry, pieces: Piece[]): Tile[] {
  const tiles: Tile[] = pieces.map((p, i) => ({ id: i, text: p.text, heart: p.heart, extra: false }));
  const heart = entry.teachChunks[entry.heartChunk];
  const extra = PATTERNS[entry.pattern].chunkDistractors.find((d) => d && d !== heart);
  if (extra) tiles.push({ id: 100, text: extra, heart: false, extra: true });
  return shuffle(tiles);
}

/** setTimeout that is cleared automatically on unmount. */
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

export function WordBuilder({ words, onFinish, onExit }: GameProps) {
  const [idx, setIdx] = useState(0);
  const [mood, setMood] = useState<Mood>('happy');
  const firstTryCount = useRef(0);
  const finished = useRef(false);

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
  const [pieces] = useState(() => piecesOf(entry));
  const [tiles] = useState(() => makeTiles(entry, pieces));
  const [placed, setPlaced] = useState(0);
  const [used, setUsed] = useState<number[]>([]);
  const [tried, setTried] = useState<number[]>([]);
  const [wobble, setWobble] = useState<number | null>(null);
  const [slotWrongs, setSlotWrongs] = useState(0);
  const [coach, setCoach] = useState<{ text: string; good: boolean } | null>(null);
  const [done, setDone] = useState(false);
  const wrongs = useRef(0);
  const firstWrong = useRef<string | undefined>(undefined);
  const advanced = useRef(false);
  const later = useLater();
  const pattern = PATTERNS[entry.pattern];

  useEffect(() => {
    const t = window.setTimeout(() => speak(`${entry.word}. ${entry.word}.`, { rate: 0.75 }), 300);
    return () => window.clearTimeout(t);
  }, [entry]);

  const tapTile = (tile: Tile) => {
    if (done || used.includes(tile.id) || tried.includes(tile.id)) return;
    const need = pieces[placed];
    if (!need) return;

    if (tile.text === need.text) {
      sfx('pop');
      setUsed([...used, tile.id]);
      setSlotWrongs(0);
      const n = placed + 1;
      setPlaced(n);
      if (coach && !coach.good) setCoach(null);
      onMood('happy');
      if (n >= pieces.length) {
        const correct = wrongs.current === 0;
        recordResult({ wordId: entry.id, game: GAME_ID, kind: 'practice', correct, answer: firstWrong.current });
        sfx('correct');
        onMood('cheer');
        setCoach({ text: correct ? 'You built it! 🎉' : 'You did it! 🎉', good: true });
        speak(`${entry.word.split('').join(', ')}. ${entry.word}!`, { rate: 0.75 });
        later(() => setDone(true), 700);
      }
      return;
    }

    // Wrong block: gentle wobble + one short hint.
    sfx('wrong');
    onMood('think');
    wrongs.current += 1;
    if (firstWrong.current === undefined) firstWrong.current = tile.text;
    setWobble(tile.id);
    later(() => setWobble((w) => (w === tile.id ? null : w)), 450);
    if (tile.extra) setTried([...tried, tile.id]);
    const sw = slotWrongs + 1;
    setSlotWrongs(sw);
    if (sw >= 2) {
      setCoach({ text: 'Tap the glowing block!', good: false });
      speak('Tap the glowing block!');
    } else if (need.heart) {
      setCoach({ text: pattern.hint, good: false });
      speak(`${pattern.hintSay} ${entry.word}.`);
    } else {
      setCoach({ text: 'Not that one. Listen again!', good: false });
      speak(`Listen: ${entry.word}.`, { rate: 0.6 });
    }
  };

  const need = pieces[placed];
  const hintId =
    !done && slotWrongs >= 2 && need ? tiles.find((t) => t.text === need.text && !used.includes(t.id) && !tried.includes(t.id))?.id : undefined;

  const next = () => {
    if (advanced.current) return;
    advanced.current = true;
    sfx('tap');
    onDone(wrongs.current === 0);
  };

  return (
    <div className="wb-round">
      <div className="play-panel wb-panel">
        <button className="wb-picture anim-bounce" onClick={() => speak(entry.word, { rate: 0.75 })} aria-label="Hear the word again">
          {entry.emoji}
        </button>

        <div className="wb-word-zone">
          {done ? (
            <div className="anim-pop">
              <HeartWord entry={entry} size="xl" />
            </div>
          ) : (
            <div className="wb-slots" aria-label={`${entry.word.length} letters`}>
              {pieces.map((p, i) => (
                <span key={i} className={`wb-group${p.heart ? ' heart' : ''}${i < placed ? ' filled' : ''}${i === placed ? ' next' : ''}`}>
                  {p.text.split('').map((ch, j) => (
                    <span key={j} className="wb-cell">
                      {i < placed ? <span className="anim-pop">{ch}</span> : null}
                    </span>
                  ))}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="wb-coach-zone">
          {coach && (
            <div key={coach.text} className={coach.good ? 'coach good anim-pop' : 'coach anim-pop'}>
              {coach.text}
            </div>
          )}
        </div>
      </div>

      <div className="answer-row wb-tiles">
        {done ? (
          <button className="big-button next wb-next anim-pop" onClick={next}>
            Next ➜
          </button>
        ) : (
          tiles.map((t) => {
            if (used.includes(t.id)) return <span key={t.id} className="wb-tile-gap" aria-hidden />;
            const cls = ['choice', 'wb-tile'];
            if (t.heart) cls.push('heart');
            if (tried.includes(t.id)) cls.push('tried');
            if (wobble === t.id) cls.push('anim-wobble');
            if (hintId === t.id) cls.push('wb-hint');
            return (
              <button key={t.id} className={cls.join(' ')} disabled={tried.includes(t.id)} onClick={() => tapTile(t)}>
                {t.text}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
