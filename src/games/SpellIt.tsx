import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { GameShell } from '../components/GameShell';
import { HeartWord } from '../components/HeartWord';
import { LetterPad } from '../components/LetterPad';
import { PATTERNS } from '../data/patterns';
import { sayWord, sfx, speak, stopSpeech } from '../engine/audio';
import { recordResult } from '../engine/progress';
import type { GameProps, WordEntry } from '../types';
import './SpellIt.css';

/**
 * Spell It (Potion Chef) — the ONLY tablet game that counts toward mastery.
 * She hears the word + sentence and spells it unaided on the full a–z pad.
 * The word length is never revealed (no empty slots): that would turn recall into recognition.
 *
 * Per round:
 *  - 1st submission = the RECALL attempt (recorded once, kind 'recall').
 *  - Wrong → coach line, "look" at the correct word for a few seconds, then it is covered
 *    and she rewrites it from memory (kind 'practice').
 *  - 3rd wrong → copy mode: the word stays visible and she copies it letter by letter.
 *  - Her wrong spelling is cleared immediately and never shown as a word.
 */

const GAME_ID = 'spell-it';
const MAX_TRIES = 3;
const PEEK_SECONDS = 3;
const MAX_LETTERS = 14;

type Phase = 'typing' | 'look' | 'copy' | 'correct' | 'copied';

interface Coach {
  /** Shown in the bubble (may contain display-only sound labels like /oi/) */
  show: string;
  /** Spoken (no slash-labels, no isolated letter groups) */
  say: string;
}

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four'];

/** Speakable stand-ins for display-only sound labels. Unknown labels become "that sound". */
const SAY_SOUND: Record<string, string> = {
  aw: 'aw',
  oo: 'oo',
  yoo: 'you',
  eye: 'eye',
  oi: 'oy',
  ee: 'long e',
  a: 'short a',
  e: 'short e',
  i: 'short i',
  o: 'short o',
  u: 'short u',
};

/** "c, o, i, n" — letter names, safe for TTS. */
function letters(s: string): string {
  return s.split('').join(', ');
}

/** Make data text (coaching lines, rules) speakable: "/oi/" → "oy", "short /e/" → "short e". */
function speechText(s: string): string {
  return s.replace(/(short )?\/([a-z]+)\//gi, (_m, _short: string | undefined, key: string) => SAY_SOUND[key.toLowerCase()] ?? 'that sound');
}

function coachFor(entry: WordEntry, typed: string): Coach {
  const { word } = entry;
  const custom = entry.coaching?.[typed];
  if (custom) return { show: custom, say: speechText(custom) };

  const lastIdx = entry.graphemes.length - 1;
  const missingIdx = entry.graphemes.findIndex((g) => g.heart && !typed.includes(g.g));
  const missing = missingIdx >= 0 ? entry.graphemes[missingIdx] : undefined;
  if (missing) {
    // Auto-chunked custom words mark a final silent e as the heart part.
    if (entry.pattern === 'custom' && missing.g === 'e' && missingIdx === lastIdx && entry.graphemes.length > 1) {
      return {
        show: `Don't forget the quiet e at the end of ${word}!`,
        say: `Don't forget the quiet e at the end of ${word}! ${letters(word)}.`,
      };
    }
    const n = missing.g.length;
    const said = SAY_SOUND[missing.soundKey];
    const phrase = said ? `the ${said} sound` : 'one sound';
    if (n === 1) {
      return {
        show: `The ${missing.sound} sound in ${word} is spelled with ${missing.g}.`,
        say: `In ${word}, ${phrase} is spelled with the letter ${missing.g}. ${letters(word)}.`,
      };
    }
    return {
      show: `The ${missing.sound} sound in ${word} needs ${n} letters: ${letters(missing.g)}.`,
      say: `In ${word}, ${phrase} needs ${NUMBER_WORDS[n] ?? n} letters: ${letters(missing.g)}. ${letters(word)}.`,
    };
  }

  const rule = (PATTERNS[entry.pattern] ?? PATTERNS.custom).rule;
  return { show: rule, say: `${speechText(rule)} ${letters(word)}.` };
}

/**
 * Timers + "speak then do" with one cancel switch. `next()` invalidates every pending
 * timer and speech callback, so a cancelled utterance's onend can never advance the game.
 * StrictMode-safe: the mount effect re-arms after the simulated unmount.
 */
function useSequencer() {
  const [seq] = useState(() => {
    let epoch = 0;
    let alive = true;
    let timers: number[] = [];
    const clear = () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers = [];
    };
    const api = {
      mount() {
        alive = true;
      },
      unmount() {
        alive = false;
        epoch++;
        clear();
      },
      next() {
        epoch++;
        clear();
      },
      later(fn: () => void, ms: number) {
        const e = epoch;
        const id = window.setTimeout(() => {
          timers = timers.filter((t) => t !== id);
          if (alive && e === epoch) fn();
        }, ms);
        timers.push(id);
      },
      /** Speak, then run `fn` once when speech ends (or after a length-based fallback — iOS sometimes skips onend). */
      speakThen(text: string, fn: () => void) {
        const e = epoch;
        let done = false;
        const go = () => {
          if (done || !alive || e !== epoch) return;
          done = true;
          fn();
        };
        speak(text, { onEnd: go });
        api.later(go, 1500 + text.length * 90);
      },
    };
    return api;
  });

  useEffect(() => {
    seq.mount();
    return () => {
      seq.unmount();
      stopSpeech();
    };
  }, [seq]);

  return seq;
}

export function SpellIt({ words, onFinish, onExit }: GameProps) {
  const [round, setRound] = useState(0);
  const [typed, setTyped] = useState('');
  const [phase, setPhase] = useState<Phase>('typing');
  const [tries, setTries] = useState(0);
  const [coach, setCoach] = useState<Coach | null>(null);
  const [peekLeft, setPeekLeft] = useState<number | null>(null);
  const [wobble, setWobble] = useState(false);

  const seq = useSequencer();
  const roundRef = useRef(0);
  /** Round index whose recall attempt has been recorded (guarantees exactly one recall per round). */
  const recallDoneFor = useRef(-1);
  /** False while a submission is being handled / feedback is showing (blocks double ✔). */
  const accepting = useRef(true);
  const stats = useRef({ firstTry: 0, completed: 0 });
  const finished = useRef(false);

  const entry: WordEntry | undefined = words[round];

  // Say the word + sentence at the start of each round. Timer-based so StrictMode's double effect is harmless.
  useEffect(() => {
    const e = words[round];
    if (!e) return;
    const t = window.setTimeout(() => sayWord(e.word, e.sentence), 400);
    return () => window.clearTimeout(t);
  }, [round, words]);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    seq.next();
    stopSpeech();
    onFinish({ correct: stats.current.firstTry, total: words.length });
  }, [seq, onFinish, words.length]);

  const goNext = useCallback(
    (fromRound: number) => {
      if (roundRef.current !== fromRound || finished.current) return;
      seq.next();
      if (fromRound + 1 >= words.length) {
        finish();
        return;
      }
      roundRef.current = fromRound + 1;
      setRound(fromRound + 1);
      setTyped('');
      setTries(0);
      setCoach(null);
      setPeekLeft(null);
      setPhase('typing');
      accepting.current = true;
    },
    [seq, words.length, finish],
  );

  const celebrate = useCallback(
    (e: WordEntry, kind: 'correct' | 'copied') => {
      stats.current.completed++;
      sfx('correct');
      setPhase(kind);
      setTyped('');
      setCoach(
        kind === 'correct'
          ? { show: 'Yes! You spelled it!', say: '' }
          : { show: 'Well done! You copied it!', say: '' },
      );
      const r = roundRef.current;
      const line = kind === 'correct' ? `Yes! ${letters(e.word)}. ${e.word}!` : `Well done! ${letters(e.word)}. ${e.word}.`;
      seq.speakThen(line, () => seq.later(() => goNext(r), 900));
    },
    [seq, goNext],
  );

  const startCountdown = useCallback((word: string) => {
    for (let s = PEEK_SECONDS; s >= 1; s--) {
      seq.later(() => setPeekLeft(s), (PEEK_SECONDS - s) * 1000);
    }
    seq.later(() => {
      // Cover: hide the word, clear the bowl, rewrite from memory.
      setPeekLeft(null);
      setTyped('');
      setCoach({ show: 'Covered! Now you spell it from memory.', say: '' });
      setPhase('typing');
      accepting.current = true;
      speak(`Now you try! ${word}.`);
    }, PEEK_SECONDS * 1000);
  }, [seq]);

  const submit = useCallback(() => {
    if (!entry || !accepting.current) return;
    if (phase === 'copy') {
      // Copy mode completes itself on the last letter; ✔ early just nudges.
      setWobble(true);
      return;
    }
    if (phase !== 'typing') return;
    if (typed.length === 0) {
      sayWord(entry.word);
      setWobble(true);
      return;
    }

    accepting.current = false;
    seq.next();
    const answer = typed;
    const correct = answer === entry.word;
    const isRecall = recallDoneFor.current !== round;
    recallDoneFor.current = round;
    recordResult({ wordId: entry.id, game: GAME_ID, kind: isRecall ? 'recall' : 'practice', correct, answer });

    if (correct) {
      if (isRecall) stats.current.firstTry++;
      celebrate(entry, 'correct');
      return;
    }

    // Wrong: remove her spelling at once — it is never left on screen.
    const n = tries + 1;
    setTries(n);
    setTyped('');
    sfx('wrong');
    const c = coachFor(entry, answer);
    setCoach(c);

    if (n >= MAX_TRIES) {
      setPhase('copy');
      accepting.current = true;
      speak(`${c.say} Now copy it, letter by letter.`);
      return;
    }

    setPeekLeft(null);
    setPhase('look');
    seq.speakThen(c.say, () => startCountdown(entry.word));
  }, [entry, phase, typed, round, tries, seq, celebrate, startCountdown]);

  const onLetter = useCallback(
    (ch: string) => {
      if (!entry || !accepting.current) return;
      if (phase === 'typing') {
        setTyped((t) => (t.length >= MAX_LETTERS ? t : t + ch));
        return;
      }
      if (phase === 'copy') {
        // Only the correct next letter is accepted, so no misspelling ever forms.
        if (ch !== entry.word[typed.length]) {
          setWobble(true);
          return;
        }
        const next = typed + ch;
        setTyped(next);
        if (next === entry.word) {
          accepting.current = false;
          seq.next();
          celebrate(entry, 'copied');
        }
      }
    },
    [entry, phase, typed, seq, celebrate],
  );

  const onBackspace = useCallback(() => {
    if (!accepting.current || (phase !== 'typing' && phase !== 'copy')) return;
    setTyped((t) => t.slice(0, -1));
  }, [phase]);

  if (!entry) {
    return (
      <GameShell title="Spell It" emoji="🧪" onExit={onExit}>
        <div className="coach">No words to spell yet!</div>
        <button className="big-btn primary" onClick={onExit}>
          Back
        </button>
      </GameShell>
    );
  }

  const padEnabled = phase === 'typing' || phase === 'copy';
  const showWin = phase === 'correct' || phase === 'copied';

  return (
    <GameShell
      title="Spell It"
      emoji="🧪"
      progress={{ current: round, total: words.length }}
      onExit={onExit}
      onReplay={() => sayWord(entry.word, entry.sentence)}
    >
      <div className="spell-it">
        <div className="si-stage">
          <div className="si-hint-row">
            <div className="si-picture" aria-hidden>
              {entry.emoji}
            </div>
            <button className="big-btn si-slow" onClick={() => speak(entry.word, { rate: 0.5 })} aria-label="Say it slowly">
              🐢 Slow
            </button>
          </div>

          {phase === 'typing' &&
            (coach ? (
              <div className="coach anim-pop">{coach.show}</div>
            ) : (
              <div className="si-instruction">Listen, then spell the whole word.</div>
            ))}

          {phase === 'look' && coach && (
            <>
              <div className="coach anim-pop">{coach.show}</div>
              <div className="si-peek anim-pop">
                <HeartWord entry={entry} size="xl" />
                <div className="si-countdown" aria-live="polite">
                  👀 {peekLeft === null ? 'Look!' : peekLeft}
                </div>
              </div>
            </>
          )}

          {phase === 'copy' && (
            <>
              {coach && <div className="coach">{coach.show}</div>}
              <div className="si-copy-label">Copy it, letter by letter:</div>
              <HeartWord entry={entry} size="xl" />
            </>
          )}

          {showWin && (
            <div className="si-win">
              <div className="si-sparkles" aria-hidden>
                {Array.from({ length: 8 }, (_, i) => (
                  <span key={i} className="si-sparkle" style={{ '--i': i } as CSSProperties}>
                    ✨
                  </span>
                ))}
              </div>
              <div className="anim-pop">
                <HeartWord entry={entry} size="xl" />
              </div>
              {coach && <div className="coach good anim-bounce">{coach.show}</div>}
              <button className="big-btn primary" onClick={() => goNext(round)}>
                Next ➜
              </button>
            </div>
          )}

          {(phase === 'typing' || phase === 'copy') && (
            <div
              className={`si-bowl${wobble ? ' anim-wobble' : ''}`}
              onAnimationEnd={(ev) => {
                if (ev.target === ev.currentTarget) setWobble(false);
              }}
              aria-label={typed ? `Your letters: ${letters(typed)}` : 'Empty potion bowl'}
            >
              <div className="si-liquid">
                {typed.split('').map((ch, i) => (
                  <span key={i} className="si-letter">
                    {ch}
                  </span>
                ))}
                <span className="si-cursor" aria-hidden />
              </div>
              <div className="si-bowl-feet" aria-hidden>
                🔥
              </div>
            </div>
          )}
        </div>

        <LetterPad onLetter={onLetter} onBackspace={onBackspace} onEnter={submit} disabled={!padEnabled} />
      </div>
    </GameShell>
  );
}
