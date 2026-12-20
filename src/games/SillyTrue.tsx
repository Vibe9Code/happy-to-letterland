import { useCallback, useId, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Mood } from '../components/Friend';
import { GameShell } from '../components/GameShell';
import { PATTERNS } from '../data/patterns';
import { SENTENCES, type SillySentence } from '../data/sentences';
import { WORDS_BY_ID } from '../data/words';
import { sfx, speak } from '../engine/audio';
import { shuffle } from '../engine/chunker';
import { recordResult } from '../engine/progress';
import type { GameProps, WordEntry } from '../types';
import { GAME_META } from './meta';
import { useSequencer } from './shared';
import './SillyTrue.css';

/**
 * Silly or True? — read a funny sentence.
 *  Step 1 (PLM highlighter): tap every word with the target sound. The counter ticks down to "Unlocked!".
 *         Tapped words show the sound's letters in gold; split digraphs (Magic E) get a rainbow arch.
 *  Step 2: "👍 Yes, true!" or "🤪 No way, silly!!" — then a gag.
 */

const GAME_ID = 'silly-true';
const META = GAME_META[GAME_ID];

interface Token {
  /** Display word with punctuation, markup removed */
  text: string;
  /** Plain lowercase word, for speech and bank lookup */
  bare: string;
  /** Split into plain / sound parts, e.g. ["cl", "ou", "d"] with sound = odd indexes */
  parts: string[];
  target: boolean;
}

function tokenize(s: SillySentence): Token[] {
  return s.text.split(' ').map((raw) => {
    const parts = raw.split(/[{}]/);
    const text = parts.join('');
    return { text, bare: text.replace(/[^A-Za-z]/g, '').toLowerCase(), parts, target: parts.length > 1 };
  });
}

function plain(s: SillySentence): string {
  return s.text.replace(/[{}]/g, '');
}

/** Pick sentences: the list's sound families first, then any, without repeats. */
function pickSentences(words: WordEntry[], n: number): SillySentence[] {
  const fams = new Set(words.map((w) => w.pattern));
  const mine = shuffle(SENTENCES.filter((s) => fams.has(s.pattern)));
  const rest = shuffle(SENTENCES.filter((s) => !fams.has(s.pattern)));
  const out: SillySentence[] = [];
  const used = new Set<string>();
  for (const s of [...mine, ...rest]) {
    // At most 2 sentences of one family per game
    const k = s.pattern;
    if (out.filter((o) => o.pattern === k).length >= 2) continue;
    if (used.has(s.text)) continue;
    used.add(s.text);
    out.push(s);
    if (out.length >= n) break;
  }
  return out;
}

function WordChip({ tok, found, onTap, wrong }: { tok: Token; found: boolean; wrong: boolean; onTap: () => void }) {
  const sounds = tok.parts.filter((_, i) => i % 2 === 1).length;
  const gid = useId();
  return (
    <button
      className={`st-word${found ? ' found' : ''}${wrong ? ' nope anim-wobble' : ''}${found && sounds > 1 ? ' split' : ''}`}
      onClick={onTap}
      aria-pressed={found}
    >
      {found
        ? tok.parts.map((p, i) =>
            i % 2 === 1 ? (
              <span key={i} className="st-hl">
                {p}
              </span>
            ) : (
              <span key={i}>{p}</span>
            ),
          )
        : tok.text}
      {found && sounds > 1 && (
        <svg className="st-arch" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden>
          <defs>
            <linearGradient id={gid}>
              <stop offset="0" stopColor="#ff5f5f" />
              <stop offset="0.3" stopColor="#ffb13b" />
              <stop offset="0.5" stopColor="#5fd47a" />
              <stop offset="0.75" stopColor="#4fa8ff" />
              <stop offset="1" stopColor="#a06bff" />
            </linearGradient>
          </defs>
          <path d="M6 28 Q50 -8 94 28" fill="none" stroke={`url(#${gid})`} strokeWidth="6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
      )}
    </button>
  );
}

export function SillyTrue({ words, onFinish, onExit }: GameProps) {
  const rounds = META.rounds;
  const sentences = useMemo(() => pickSentences(words, rounds), [words, rounds]);
  const [round, setRound] = useState(0);
  const [found, setFound] = useState<Set<number>>(new Set());
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [misses, setMisses] = useState(0);
  const [verdict, setVerdict] = useState<null | { said: boolean; right: boolean }>(null);
  const seq = useSequencer();
  const stats = useRef({ correct: 0 });
  const finished = useRef(false);

  const s = sentences[round];
  const tokens = useMemo(() => (s ? tokenize(s) : []), [s]);
  const targets = tokens.filter((t) => t.target).length;
  const left = targets - found.size;
  const unlocked = targets > 0 && left === 0;

  const readSentence = useCallback(() => {
    if (s) speak(plain(s), { rate: 0.85 });
  }, [s]);

  const tap = (i: number) => {
    if (!s || verdict || unlocked) return;
    const tok = tokens[i];
    if (found.has(i)) return;
    if (tok.target) {
      const next = new Set(found);
      next.add(i);
      setFound(next);
      sfx(next.size === targets ? 'chime' : 'pop');
      speak(tok.bare);
      if (next.size === targets) {
        seq.later(() => speak(`Unlocked! ${plain(s)} Is it true, or silly?`, { rate: 0.9 }), 700);
      }
    } else {
      setWrongIdx(i);
      setMisses((m) => m + 1);
      sfx('wrong');
      speak(`${tok.bare}. Listen for ${s.soundSay}.`);
      seq.later(() => setWrongIdx(null), 600);
    }
  };

  const decide = (said: boolean) => {
    if (!s || verdict || !unlocked) return;
    const right = said === s.answer;
    setVerdict({ said, right });
    const firstTry = right && misses === 0;
    if (firstTry) stats.current.correct++;
    sfx(right ? 'win' : 'pop');
    // Practice credit for bank words she highlighted.
    for (const t of tokens) {
      if (t.target && WORDS_BY_ID[t.bare]) recordResult({ wordId: t.bare, game: GAME_ID, kind: 'practice', correct: misses === 0 });
    }
    const line = s.answer ? (right ? 'Yes! That is true!' : 'Actually, that one is true!') : right ? 'Ha ha! So silly!' : 'No way! That is silly!';
    speak(line);
  };

  const next = () => {
    if (finished.current) return;
    seq.next();
    if (round + 1 >= sentences.length) {
      finished.current = true;
      onFinish({ correct: stats.current.correct, total: sentences.length });
      return;
    }
    setRound(round + 1);
    setFound(new Set());
    setMisses(0);
    setVerdict(null);
    setWrongIdx(null);
  };

  if (!s) {
    return (
      <GameShell title={META.title} color={META.color} friend={META.friend} prompt="No sentences yet!" onExit={onExit}>
        <button className="big-button next" onClick={onExit}>
          Home
        </button>
      </GameShell>
    );
  }

  const pattern = PATTERNS[s.pattern];
  const mood: Mood = verdict ? (verdict.right ? 'cheer' : 'think') : unlocked ? 'cheer' : misses > 0 ? 'think' : 'happy';
  const prompt = verdict
    ? s.answer
      ? '👍 It’s TRUE!'
      : '🤪 It’s SILLY!'
    : unlocked
      ? 'Unlocked! Is it true… or silly?'
      : 'Tap every word with the sound!';

  return (
    <GameShell
      title={META.title}
      color={META.color}
      friend={META.friend}
      friendMood={mood}
      prompt={
        <span className="anim-pop" key={`${round}-${unlocked}-${!!verdict}`}>
          {prompt}
        </span>
      }
      progress={{ current: round, total: sentences.length }}
      onExit={onExit}
      onReplay={readSentence}
    >
      <div className="silly-true">
        <section className="play-panel st-panel" style={{ '--pc': pattern.color } as CSSProperties}>
          <div className="st-head">
            <button className="st-sound" onClick={() => speak(`Find the words with ${s.soundSay}.`)}>
              <span className="st-marker" aria-hidden>
                🖍️
              </span>
              <span>{s.sound}</span>
            </button>
            <div className={`st-counter${unlocked ? ' open' : ''}`} key={left} aria-live="polite">
              {unlocked ? '🔓' : left}
            </div>
          </div>

          <p className="st-sentence" key={round}>
            {tokens.map((t, i) => (
              <WordChip key={i} tok={t} found={found.has(i)} wrong={wrongIdx === i} onTap={() => tap(i)} />
            ))}
          </p>

          {verdict && (
            <div className={`st-gag ${s.answer ? 'true' : 'silly'}`} aria-hidden>
              {Array.from(s.gag).length > 0 && <span className="st-gag-emoji">{s.gag}</span>}
              {!s.answer && (
                <span className="st-gag-burst">
                  {['🤪', '😂', '🎈', '🤪', '😂'].map((e, i) => (
                    <span key={i} style={{ '--i': i } as CSSProperties}>
                      {e}
                    </span>
                  ))}
                </span>
              )}
            </div>
          )}
        </section>

        <div className="answer-row st-answers">
          {!verdict ? (
            <>
              <button className="big-button st-yes" disabled={!unlocked} onClick={() => decide(true)}>
                👍 Yes, true!
              </button>
              <button className="big-button st-no" disabled={!unlocked} onClick={() => decide(false)}>
                🤪 No way, silly!!
              </button>
            </>
          ) : (
            <button className="big-button next anim-bounce st-next" onClick={next}>
              Next ➜
            </button>
          )}
        </div>
      </div>
    </GameShell>
  );
}
