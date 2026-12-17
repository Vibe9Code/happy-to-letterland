import { useEffect, useRef, useState } from 'react';
import { Friend, type Mood } from '../components/Friend';
import { GameShell } from '../components/GameShell';
import { HeartWord } from '../components/HeartWord';
import { WritePad, type WritePadHandle } from '../components/WritePad';
import { friendName } from '../data/friends';
import { sfx, speak, stopSpeech } from '../engine/audio';
import { recordResult } from '../engine/progress';
import type { GameProps, WordEntry } from '../types';
import { GAME_META } from './meta';
import './WriteIt.css';

/**
 * Write It (with Pip the piglet) — she writes each word with her finger on the screen.
 * Practice: Look → Trace (grey letters to write over) → Write it alone → Check.
 * Test:     Listen (like school dictation) → Write → Check. Only Test mode counts as unaided recall.
 * Check: her writing stays on top and the correct word appears underneath on the same lines;
 * she (with a grown-up) taps "Same!" or "Not yet". Her writing is never turned into a typed word.
 */

const GAME_ID = 'write-it';
const META = GAME_META[GAME_ID];

type Mode = 'practice' | 'test';
type Step = 'look' | 'trace' | 'write' | 'check';

function dedupe(words: WordEntry[]): WordEntry[] {
  const seen = new Set<string>();
  return words.filter((w) => (seen.has(w.id) ? false : (seen.add(w.id), true)));
}

function letters(word: string): string {
  return word.split('').join(', ');
}

function stepSpeech(step: Step, mode: Mode, entry: WordEntry, n: number): string {
  switch (step) {
    case 'look':
      return `Look! ${entry.word}. ${letters(entry.word)}. ${entry.word}.`;
    case 'trace':
      return `Trace over the grey letters with your finger. ${letters(entry.word)}.`;
    case 'write':
      return mode === 'test'
        ? `Number ${n}. ${entry.word}. ${entry.sentence} ${entry.word}.`
        : `Now write ${entry.word} all by yourself!`;
    case 'check':
      return 'Look carefully. Is every letter the same?';
  }
}

export function WriteIt({ words, onFinish, onExit }: GameProps) {
  const [list] = useState(() => dedupe(words));
  const [mode, setMode] = useState<Mode>('practice');
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState<Step>('look');
  const [hasInk, setHasInk] = useState(false);
  /** Practice: a "Not yet" sends her round once more (trace → write). */
  const [retried, setRetried] = useState(false);
  const [judged, setJudged] = useState<boolean | null>(null);
  const padRef = useRef<WritePadHandle>(null);
  const firstTry = useRef(0);
  const finished = useRef(false);

  const entry: WordEntry | undefined = list[index];

  // Speak for the current screen (timer, so StrictMode's double effect speaks once).
  useEffect(() => {
    if (!started || !entry) return;
    const t = window.setTimeout(() => speak(stepSpeech(step, mode, entry, index + 1), { rate: 0.8 }), 350);
    return () => window.clearTimeout(t);
  }, [started, step, index, entry, mode]);

  useEffect(() => {
    if (started) return;
    const t = window.setTimeout(() => speak('Write the words with your finger!'), 350);
    return () => window.clearTimeout(t);
  }, [started]);

  useEffect(() => () => stopSpeech(), []);

  const begin = () => {
    if (list.length === 0) return;
    sfx('tap');
    setIndex(0);
    setStep(mode === 'test' ? 'write' : 'look');
    setStarted(true);
  };

  const goto = (s: Step) => {
    sfx('tap');
    setHasInk(false);
    setJudged(null);
    setStep(s);
  };

  const nextWord = () => {
    sfx('tap');
    if (index + 1 >= list.length) {
      if (finished.current) return;
      finished.current = true;
      stopSpeech();
      onFinish({ correct: firstTry.current, total: list.length });
      return;
    }
    setIndex(index + 1);
    setRetried(false);
    setHasInk(false);
    setJudged(null);
    setStep(mode === 'test' ? 'write' : 'look');
  };

  const judge = (same: boolean) => {
    if (!entry || judged !== null) return;
    const firstCheck = !retried;
    if (firstCheck) {
      recordResult({ wordId: entry.id, game: GAME_ID, kind: mode === 'test' ? 'recall' : 'practice', correct: same });
      if (same) firstTry.current += 1;
    }
    setJudged(same);
    if (same) {
      sfx('correct');
      speak(`Well done! ${entry.word}!`);
    } else {
      sfx('pop');
      speak(`That's OK! ${entry.word} is spelled ${letters(entry.word)}.`, { rate: 0.8 });
    }
  };

  const tryAgain = () => {
    setRetried(true);
    goto('trace');
  };

  const replay = () => {
    if (!started || !entry) speak('Write the words with your finger!');
    else speak(stepSpeech(step, mode, entry, index + 1), { rate: 0.8 });
  };

  const pip = friendName(META.friend);
  let prompt = 'Write the words with your finger!';
  let mood: Mood = 'happy';
  if (started && entry) {
    if (step === 'look') prompt = 'Look at the word carefully.';
    else if (step === 'trace') prompt = 'Trace over the grey letters.';
    else if (step === 'write') prompt = mode === 'test' ? `Listen, and write number ${index + 1}.` : 'Now write it by yourself!';
    else {
      prompt = judged === null ? 'Is every letter the same?' : judged ? 'Well done!' : 'That’s OK, keep practising!';
      mood = judged === null ? 'think' : judged ? 'cheer' : 'happy';
    }
  }

  const steps: { id: Step; icon: string; label: string }[] =
    mode === 'practice'
      ? [
          { id: 'look', icon: '👀', label: 'Look' },
          { id: 'trace', icon: '✍️', label: 'Trace' },
          { id: 'write', icon: '🙈', label: 'Write' },
          { id: 'check', icon: '✅', label: 'Check' },
        ]
      : [
          { id: 'write', icon: '👂', label: 'Listen & write' },
          { id: 'check', icon: '✅', label: 'Check' },
        ];
  const stepIdx = steps.findIndex((x) => x.id === step);

  return (
    <GameShell
      title={META.title}
      color={META.color}
      friend={META.friend}
      friendMood={mood}
      prompt={<span key={`${started}-${step}-${index}-${judged}`}>{prompt}</span>}
      progress={started ? { current: index, total: list.length } : undefined}
      onExit={onExit}
      onReplay={replay}
    >
      <div className="write-it">
        {!started && (
          <div className="pt-card-wrap">
            <div className="pt-level-card">
              <div className="pt-level-art" aria-hidden>
                <span className="pt-art-item pencil">☝️</span>
                <span className="pt-art-pip">
                  <Friend id="pip" mood="happy" />
                </span>
                <span className="pt-art-item book">✍️</span>
              </div>
              {list.length === 0 ? (
                <>
                  <h2>No words yet</h2>
                  <p className="pt-card-sub">Ask a grown-up to add this week's words.</p>
                  <button className="big-button wi-soft" onClick={onExit}>
                    Back
                  </button>
                </>
              ) : (
                <>
                  <h2>Write It</h2>
                  <p className="pt-card-sub">
                    Write {list.length} {list.length === 1 ? 'word' : 'words'} with your finger, with {pip}.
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
                        ✍️
                      </span>
                      <span className="pt-mode-name">Practice</span>
                      <span className="pt-mode-sub">Look, trace, then write</span>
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
                  <button className="big-button next pt-start" onClick={begin}>
                    Start ➜
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {started && entry && (
          <>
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

            <section className="play-panel wi-scene" aria-label="Word">
              {step === 'look' ? (
                <div className="wi-look anim-pop" key={`${index}-look`}>
                  <span className="wi-emoji" aria-hidden>
                    {entry.emoji}
                  </span>
                  <HeartWord entry={entry} size="xl" />
                </div>
              ) : (
                <>
                  {step !== 'check' && (
                    <button className="wi-emoji small" onClick={replay} aria-label="Hear it again">
                      {entry.emoji}
                    </button>
                  )}
                  {step === 'check' && <span className="wi-label">You wrote:</span>}
                  <WritePad
                    key={`${index}-${step === 'check' ? 'write' : step}-${retried}`}
                    ref={padRef}
                    entry={entry}
                    show={step === 'trace' ? 'ghost' : 'blank'}
                    readOnly={step === 'check'}
                    onInk={setHasInk}
                    className={step === 'check' ? 'wi-pad small' : 'wi-pad'}
                  />
                  {step === 'check' && (
                    <>
                      <span className="wi-label">The word is:</span>
                      <WritePad entry={entry} show="model" readOnly className="wi-pad small model anim-pop" />
                    </>
                  )}
                </>
              )}
            </section>

            <div className="answer-row wi-actions">
              {step === 'look' && (
                <button className="big-button next wi-go" onClick={() => goto('trace')}>
                  Trace it ✍️
                </button>
              )}
              {(step === 'trace' || step === 'write') && (
                <>
                  <button className="big-button wi-soft" onClick={() => padRef.current?.undo()} disabled={!hasInk} aria-label="Undo the last line">
                    ↩️ Undo
                  </button>
                  <button className="big-button wi-soft" onClick={() => padRef.current?.clear()} disabled={!hasInk}>
                    🧽 Clear
                  </button>
                  {step === 'trace' ? (
                    <button className="big-button next wi-go" onClick={() => goto('write')} disabled={!hasInk}>
                      Done ✓
                    </button>
                  ) : (
                    <button
                      className="big-button next wi-go"
                      onClick={() => {
                        sfx('tap');
                        setJudged(null);
                        setStep('check');
                      }}
                      disabled={!hasInk}
                    >
                      Check ✓
                    </button>
                  )}
                </>
              )}
              {step === 'check' && judged === null && (
                <>
                  <button className="big-button wi-notyet" onClick={() => judge(false)}>
                    🔁 Not yet
                  </button>
                  <button className="big-button again wi-go" onClick={() => judge(true)}>
                    ✅ Same!
                  </button>
                </>
              )}
              {step === 'check' && judged !== null && (
                <>
                  {judged === false && mode === 'practice' && !retried && (
                    <button className="big-button wi-soft" onClick={tryAgain}>
                      ✍️ Try again
                    </button>
                  )}
                  <button className="big-button next wi-go anim-pop" onClick={nextWord}>
                    {index + 1 >= list.length ? 'Finish 🎉' : 'Next word ➜'}
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </GameShell>
  );
}
