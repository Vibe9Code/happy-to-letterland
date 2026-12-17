import { useEffect, useRef, useState } from 'react';
import { Friend, type Mood } from '../components/Friend';
import { GameShell } from '../components/GameShell';
import { HeartWord } from '../components/HeartWord';
import { sayWord, sfx, speak, spellOut, stopSpeech } from '../engine/audio';
import { recordResult } from '../engine/progress';
import { friendName } from '../data/friends';
import type { GameProps, WordEntry } from '../types';
import { GAME_META } from './meta';
import './PencilTest.css';

/**
 * Pencil Test (with Pip the piglet) — real paper + pencil, like her class dictation.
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

  const meta = GAME_META[GAME_ID];
  const pip = friendName(meta.friend);
  const markedCount = list.filter((w) => marks[w.id] !== undefined).length;

  let prompt: string;
  let mood: Mood = 'happy';
  if (stage === 'intro') prompt = list.length === 0 ? 'No words this week yet!' : INTRO_LINE;
  else if (stage === 'check') {
    prompt = CHECK_LINE;
    if (allMarked) mood = 'cheer';
  } else if (step === 'look') prompt = 'Look at the word. See the heart letters?';
  else if (step === 'say') prompt = 'Say the letters out loud!';
  else if (step === 'cover') prompt = 'Now write it in your book!';
  else prompt = `Listen, and write number ${index + 1}.`;

  const steps: { id: Step; icon: string; label: string }[] = [
    { id: 'look', icon: '👀', label: 'Look' },
    { id: 'say', icon: '🗣️', label: 'Say' },
    { id: 'cover', icon: '🙈', label: 'Cover & write' },
  ];
  const stepIdx = steps.findIndex((x) => x.id === step);

  return (
    <GameShell
      title={meta.title}
      color={meta.color}
      friend={meta.friend}
      friendMood={mood}
      prompt={
        <span className="pt-prompt" key={`${stage}-${step}-${index}`}>
          {prompt}
        </span>
      }
      progress={progress}
      onExit={onExit}
      onReplay={replay}
    >
      <div className={`pencil-test is-${stage}`}>
        {stage === 'intro' && (
          <div className="pt-card-wrap">
            <div className="pt-level-card">
              <div className="pt-level-art" aria-hidden>
                <span className="pt-art-item pencil">✏️</span>
                <span className="pt-art-pip">
                  <Friend id="pip" mood="happy" />
                </span>
                <span className="pt-art-item book">📒</span>
              </div>
              {list.length === 0 ? (
                <>
                  <h2>No words yet</h2>
                  <p className="pt-card-sub">Ask a grown-up to add this week's words.</p>
                  <button className="big-button pt-soft" onClick={onExit}>
                    Back
                  </button>
                </>
              ) : (
                <>
                  <h2>Pencil Test</h2>
                  <p className="pt-card-sub">
                    Write {list.length} {list.length === 1 ? 'word' : 'words'} in your book with {pip}.
                  </p>
                  <div className="pt-mode" role="radiogroup" aria-label="Mode">
                    <button
                      role="radio"
                      aria-checked={mode === 'practice'}
                      className={`pt-mode-card practice${mode === 'practice' ? ' is-on' : ''}`}
                      onClick={() => {
                        sfx('tap');
                        setMode('practice');
                      }}
                    >
                      <span className="pt-mode-icon" aria-hidden>
                        👀
                      </span>
                      <span className="pt-mode-name">Practice</span>
                      <span className="pt-mode-sub">Look, say, cover, write</span>
                      <span className="pt-mode-tick" aria-hidden>
                        ✓
                      </span>
                    </button>
                    <button
                      role="radio"
                      aria-checked={mode === 'test'}
                      className={`pt-mode-card test${mode === 'test' ? ' is-on' : ''}`}
                      onClick={() => {
                        sfx('tap');
                        setMode('test');
                      }}
                    >
                      <span className="pt-mode-icon" aria-hidden>
                        🏫
                      </span>
                      <span className="pt-mode-name">Test</span>
                      <span className="pt-mode-sub">Just listen, like school</span>
                      <span className="pt-mode-tick" aria-hidden>
                        ✓
                      </span>
                    </button>
                  </div>
                  <button className="big-button next pt-start" onClick={start}>
                    Start ➜
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {stage === 'word' && entry && (
          <>
            {mode === 'practice' && (
              <ol className="pt-steps" aria-label="Steps">
                {steps.map((x, i) => (
                  <li key={x.id} className={i === stepIdx ? 'now' : i < stepIdx ? 'done' : ''} aria-current={i === stepIdx ? 'step' : undefined}>
                    <span className="pt-step-dot" aria-hidden>
                      {i < stepIdx ? '✓' : x.icon}
                    </span>
                    <span className="pt-step-label">{x.label}</span>
                  </li>
                ))}
              </ol>
            )}

            <section className={`play-panel pt-scene step-${step}`} aria-label="Word">
              {(step === 'look' || step === 'say') && (
                <div className="pt-word-card anim-pop" key={`${index}-show`}>
                  <span className="pt-word-emoji" aria-hidden>
                    {entry.emoji}
                  </span>
                  <HeartWord entry={entry} size="xl" />
                  {step === 'say' && (
                    <span className="pt-say-badge" aria-hidden>
                      🗣️
                    </span>
                  )}
                </div>
              )}

              {step === 'cover' && (
                <div className="pt-word-card pt-covered" key={`${index}-cover`}>
                  <span className="pt-word-emoji" aria-hidden>
                    {entry.emoji}
                  </span>
                  <div className="pt-flap">
                    <span className="pt-flap-pip" aria-hidden>
                      <Friend id="pip" mood="cheer" />
                    </span>
                    <span className="pt-flap-text">Shh… {pip} is hiding it!</span>
                  </div>
                </div>
              )}

              {step === 'write' && (
                <div className="pt-notebook anim-pop" key={`${index}-write`} aria-label={`Write number ${index + 1}`}>
                  <span className="pt-rings" aria-hidden>
                    {Array.from({ length: 7 }, (_, i) => (
                      <i key={i} />
                    ))}
                  </span>
                  <span className="pt-page">
                    <span className="pt-number">{index + 1}.</span>
                    <span className="pt-line" />
                    <span className="pt-pencil" aria-hidden>
                      ✏️
                    </span>
                  </span>
                </div>
              )}
            </section>

            <div className="answer-row pt-actions">
              {step === 'look' && (
                <button className="big-button next pt-go" onClick={advance}>
                  I looked 👀
                </button>
              )}
              {step === 'say' && (
                <>
                  <button
                    className="big-button pt-soft"
                    onClick={() => {
                      epoch.current++;
                      spellOut(entry.word);
                    }}
                  >
                    🔊 Letters
                  </button>
                  <button className="big-button next pt-go" onClick={advance}>
                    I said it 🗣️
                  </button>
                </>
              )}
              {(step === 'cover' || step === 'write') && (
                <>
                  <button
                    className="big-button pt-soft"
                    onClick={() => {
                      epoch.current++;
                      speak(entry.word, { rate: 0.5 });
                    }}
                  >
                    🐢 Slow
                  </button>
                  <button className="big-button again pt-go" onClick={advance}>
                    I wrote it ✏️
                  </button>
                </>
              )}
            </div>
          </>
        )}

        {stage === 'check' && (
          <div className="pt-check">
            <div className="pt-check-head">
              <strong>Grown-up check</strong>
              <span>
                Tap ⭐ if it's spelled right in the book, 🌱 if it needs more practice. ({markedCount}/{list.length})
              </span>
            </div>
            <ul className="pt-check-list">
              {list.map((w, i) => {
                const m = marks[w.id];
                return (
                  <li key={w.id} className={`pt-check-row${m === true ? ' got' : m === false ? ' more' : ''}`}>
                    <span className="pt-check-num">{i + 1}</span>
                    <span className="pt-check-emoji" aria-hidden>
                      {w.emoji}
                    </span>
                    <span className="pt-check-word">
                      <HeartWord entry={w} size="lg" />
                    </span>
                    <span className="pt-check-btns">
                      <button className={`big-button pt-mark got${m === true ? ' is-on' : ''}`} aria-pressed={m === true} onClick={() => mark(w.id, true)}>
                        ⭐ Got it
                      </button>
                      <button
                        className={`big-button pt-mark more${m === false ? ' is-on' : ''}`}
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
            <button className="big-button next pt-finish" disabled={!allMarked} onClick={finish}>
              {allMarked ? 'Finish 🎉' : 'Mark every word'}
            </button>
          </div>
        )}
      </div>
    </GameShell>
  );
}
