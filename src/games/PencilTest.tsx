import { useEffect, useRef, useState, type ReactNode } from 'react';
import { GameShell } from '../components/GameShell';
import { HeartWord } from '../components/HeartWord';
import { sayWord, sfx, speak, spellOut, stopSpeech } from '../engine/audio';
import { recordResult } from '../engine/progress';
import type { GameProps, WordEntry } from '../types';
import './PencilTest.css';

/**
 * Pencil Test (Owl Teacher) — real paper + pencil, like her class dictation.
 * Practice mode: Look → Say → Cover & Write for each word, then Check.
 * Test mode:     "Write number N" (dictation only), then Check.
 * A grown-up marks each word ⭐ / 🌱 against the book. Only Test mode counts as unaided recall.
 */

const GAME_ID = 'pencil-test';
/** One extra star for writing with a real pencil. */
const PENCIL_BONUS = 1;

type Mode = 'practice' | 'test';
type Stage = 'intro' | 'word' | 'check';
type Step = 'look' | 'say' | 'cover' | 'write';

const INTRO_LINE = 'Get your pencil and your book!';
const CHECK_LINE = 'Grown-up check! Compare with the book.';

function dedupe(words: WordEntry[]): WordEntry[] {
  const seen = new Set<string>();
  return words.filter((w) => (seen.has(w.id) ? false : (seen.add(w.id), true)));
}

/**
 * Speak `text`, then run `then` — unless something else has spoken since (epoch changed).
 * Bumping the epoch first means a cancelled utterance's onend can't fire a stale follow-up.
 */
function speakThen(epoch: { current: number }, text: string, then: () => void): void {
  const e = ++epoch.current;
  speak(text, {
    onEnd: () => {
      if (epoch.current === e) then();
    },
  });
}

function playStep(epoch: { current: number }, entry: WordEntry, step: Step, n: number): void {
  switch (step) {
    case 'look':
      speakThen(epoch, `Look! ${entry.word}.`, () => spellOut(entry.word));
      break;
    case 'say':
      epoch.current++;
      speak('Now you say the letters out loud!');
      break;
    case 'cover':
      speakThen(epoch, 'Now write it in your book!', () => sayWord(entry.word, entry.sentence));
      break;
    case 'write':
      speakThen(epoch, `Number ${n}.`, () => sayWord(entry.word, entry.sentence));
      break;
  }
}

function Owl({ children }: { children: ReactNode }) {
  return (
    <div className="pt-owl-row">
      <div className="pt-owl" aria-hidden>
        🦉
      </div>
      <div className="pt-bubble">{children}</div>
    </div>
  );
}

export function PencilTest({ words, onFinish, onExit }: GameProps) {
  const [list] = useState(() => dedupe(words));
  const [mode, setMode] = useState<Mode>('practice');
  const [stage, setStage] = useState<Stage>('intro');
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState<Step>('look');
  const [marks, setMarks] = useState<Record<string, boolean>>({});
  const epoch = useRef(0);
  const finished = useRef(false);

  const entry: WordEntry | undefined = list[index];

  // Speak for the current screen. Timer-based so StrictMode's double effect only speaks once.
  useEffect(() => {
    const ep = epoch; // a counter ref, not a DOM node
    let run: (() => void) | null = null;
    if (stage === 'intro') run = () => speak(INTRO_LINE);
    else if (stage === 'check') run = () => speak(CHECK_LINE);
    else {
      const e = list[index];
      if (e) run = () => playStep(ep, e, step, index + 1);
    }
    if (!run) return;
    const t = window.setTimeout(run, 350);
    return () => {
      window.clearTimeout(t);
      ep.current++;
    };
  }, [stage, step, index, list]);

  // Stop talking when leaving the game.
  useEffect(() => {
    const ep = epoch;
    return () => {
      ep.current++;
      stopSpeech();
    };
  }, []);

  const start = () => {
    if (list.length === 0) return;
    sfx('tap');
    setIndex(0);
    setStep(mode === 'test' ? 'write' : 'look');
    setStage('word');
  };

  const nextWord = () => {
    if (index + 1 >= list.length) {
      setStage('check');
      return;
    }
    setIndex(index + 1);
    setStep(mode === 'test' ? 'write' : 'look');
  };

  const advance = () => {
    sfx('tap');
    if (step === 'look') setStep('say');
    else if (step === 'say') setStep('cover');
    else nextWord();
  };

  const replay = () => {
    if (stage === 'intro') {
      epoch.current++;
      speak(INTRO_LINE);
    } else if (stage === 'check') {
      epoch.current++;
      speak(CHECK_LINE);
    } else if (entry) {
      if (step === 'say') {
        epoch.current++;
        spellOut(entry.word);
      } else {
        playStep(epoch, entry, step, index + 1);
      }
    }
  };

  const mark = (id: string, good: boolean) => {
    sfx(good ? 'chime' : 'pop');
    setMarks((m) => ({ ...m, [id]: good }));
  };

  const allMarked = list.every((w) => marks[w.id] !== undefined);
  const stars = list.filter((w) => marks[w.id] === true).length;

  const finish = () => {
    if (!allMarked || finished.current) return;
    finished.current = true;
    epoch.current++;
    stopSpeech();
    for (const w of list) {
      recordResult({ wordId: w.id, game: GAME_ID, kind: mode === 'test' ? 'recall' : 'practice', correct: marks[w.id] === true });
    }
    onFinish({ correct: stars, total: list.length, bonus: PENCIL_BONUS });
  };

  const progress =
    stage === 'word' ? { current: index, total: list.length } : stage === 'check' ? { current: list.length, total: list.length } : undefined;

  return (
    <GameShell title="Pencil Test" emoji="✏️" progress={progress} onExit={onExit} onReplay={replay}>
      <div className="pencil-test">
        {stage === 'intro' && (
          <div className="pt-intro">
            <Owl>
              <strong>{INTRO_LINE}</strong>
              <div className="pt-sub">✏️ 📒</div>
            </Owl>
            {list.length === 0 ? (
              <>
                <div className="coach">No words this week yet. Ask a grown-up to add some!</div>
                <button className="big-btn" onClick={onExit}>
                  Back
                </button>
              </>
            ) : (
              <>
                <div className="pt-mode" role="radiogroup" aria-label="Mode">
                  <button
                    role="radio"
                    aria-checked={mode === 'practice'}
                    className={`big-btn pt-mode-btn${mode === 'practice' ? ' primary' : ''}`}
                    onClick={() => {
                      sfx('tap');
                      setMode('practice');
                    }}
                  >
                    👀 Practice
                    <span className="pt-mode-note">look first</span>
                  </button>
                  <button
                    role="radio"
                    aria-checked={mode === 'test'}
                    className={`big-btn pt-mode-btn${mode === 'test' ? ' primary' : ''}`}
                    onClick={() => {
                      sfx('tap');
                      setMode('test');
                    }}
                  >
                    🏫 Test
                    <span className="pt-mode-note">like school</span>
                  </button>
                </div>
                <button className="big-btn good pt-start" onClick={start}>
                  Start ➜
                </button>
              </>
            )}
          </div>
        )}

        {stage === 'word' && entry && (
          <div className="pt-word">
            {mode === 'practice' && (
              <ol className="pt-steps" aria-label="Steps">
                <li className={step === 'look' ? 'now' : 'done'}>👀 Look</li>
                <li className={step === 'say' ? 'now' : step === 'look' ? '' : 'done'}>🗣️ Say</li>
                <li className={step === 'cover' ? 'now' : ''}>🙈 Cover &amp; write</li>
              </ol>
            )}

            {(step === 'look' || step === 'say') && (
              <>
                <Owl>{step === 'look' ? 'Look at the word. See the heart letters?' : 'Say the letters out loud!'}</Owl>
                <div className="pt-card anim-pop" key={`${index}-show`}>
                  <span className="pt-emoji" aria-hidden>
                    {entry.emoji}
                  </span>
                  <HeartWord entry={entry} size="xl" />
                </div>
                {step === 'look' ? (
                  <button className="big-btn primary pt-go" onClick={advance}>
                    I looked 👀
                  </button>
                ) : (
                  <div className="pt-row">
                    <button
                      className="big-btn"
                      onClick={() => {
                        epoch.current++;
                        spellOut(entry.word);
                      }}
                    >
                      🔊 Letters
                    </button>
                    <button className="big-btn primary pt-go" onClick={advance}>
                      I said it 🗣️
                    </button>
                  </div>
                )}
              </>
            )}

            {step === 'cover' && (
              <>
                <Owl>Now write it in your book!</Owl>
                <div className="pt-card pt-covered" key={`${index}-cover`}>
                  <div className="pt-cover-flap">
                    <span className="pt-cover-owl" aria-hidden>
                      🦉
                    </span>
                    <span className="pt-cover-text">Shh… it’s hidden!</span>
                  </div>
                </div>
                <div className="pt-row">
                  <button
                    className="big-btn"
                    onClick={() => {
                      epoch.current++;
                      speak(entry.word, { rate: 0.5 });
                    }}
                  >
                    🐢 Slow
                  </button>
                  <button className="big-btn good pt-go" onClick={advance}>
                    I wrote it ✏️
                  </button>
                </div>
              </>
            )}

            {step === 'write' && (
              <>
                <Owl>Listen, and write number {index + 1}.</Owl>
                <div className="pt-notebook anim-pop" key={`${index}-write`} aria-label={`Write number ${index + 1}`}>
                  <span className="pt-number">{index + 1}.</span>
                  <span className="pt-line" />
                  <span className="pt-pencil" aria-hidden>
                    ✏️
                  </span>
                </div>
                <div className="pt-row">
                  <button
                    className="big-btn"
                    onClick={() => {
                      epoch.current++;
                      speak(entry.word, { rate: 0.5 });
                    }}
                  >
                    🐢 Slow
                  </button>
                  <button className="big-btn good pt-go" onClick={advance}>
                    I wrote it ✏️
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {stage === 'check' && (
          <div className="pt-check">
            <Owl>
              <strong>Grown-up check:</strong> compare with the book.
              <div className="pt-sub">Tap ⭐ if it’s spelled right, 🌱 if it needs more practice.</div>
            </Owl>
            <ul className="pt-check-list">
              {list.map((w) => {
                const m = marks[w.id];
                return (
                  <li key={w.id} className={`pt-check-row${m === true ? ' got' : m === false ? ' more' : ''}`}>
                    <span className="pt-check-emoji" aria-hidden>
                      {w.emoji}
                    </span>
                    <span className="pt-check-word">
                      <HeartWord entry={w} size="lg" />
                    </span>
                    <span className="pt-check-btns">
                      <button
                        className={`big-btn pt-mark${m === true ? ' good' : ''}`}
                        aria-pressed={m === true}
                        onClick={() => mark(w.id, true)}
                      >
                        ⭐ Got it
                      </button>
                      <button
                        className={`big-btn pt-mark${m === false ? ' practise' : ''}`}
                        aria-pressed={m === false}
                        onClick={() => mark(w.id, false)}
                      >
                        🌱 Practise more
                      </button>
                    </span>
                  </li>
                );
              })}
            </ul>
            <button className="big-btn primary pt-finish" disabled={!allMarked} onClick={finish}>
              {allMarked ? 'Finish 🎉' : 'Mark every word'}
            </button>
          </div>
        )}
      </div>
    </GameShell>
  );
}
