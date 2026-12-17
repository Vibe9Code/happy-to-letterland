import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { GameShell } from '../components/GameShell';
import type { Mood } from '../components/Friend';
import { HeartWord } from '../components/HeartWord';
import { PATTERNS } from '../data/patterns';
import { playClip, sayWord, sfx, speak, stopSpeech } from '../engine/audio';
import { shuffle } from '../engine/chunker';
import { recordResult } from '../engine/progress';
import type { GameProps, WordEntry } from '../types';
import { GAME_META } from './meta';
import './SoundTrain.css';

const GAME_ID = 'sound-train';
const META = GAME_META[GAME_ID];
const MAX_RINGS = 9;
const LIGHT_START_MS = 500;
const LIGHT_STEP_MS = 550;
const DEPART_MS = 1700;

/** Sound clips that failed to load this session — don't keep asking for them. */
const missingClips = new Set<string>();

function tryClip(soundKey: string): void {
  if (!soundKey || missingClips.has(soundKey)) return;
  void playClip(`audio/sounds/${soundKey}.mp3`).then((ok) => {
    if (!ok) missingClips.add(soundKey);
  });
}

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

interface Crate {
  id: number;
  text: string;
  decoy: boolean;
}

/** One crate per grapheme ("oi" is ONE crate) + 2 decoys, shuffled. */
function makeCrates(entry: WordEntry): Crate[] {
  const inWord = new Set(entry.graphemes.map((g) => g.g));
  const hearts = entry.graphemes.filter((g) => g.heart).map((g) => g.g);
  const decoys = shuffle(PATTERNS[entry.pattern].chunkDistractors.filter((d) => d && !hearts.includes(d) && !inWord.has(d))).slice(0, 2);
  if (decoys.length < 2) {
    const vowels = shuffle(['a', 'e', 'i', 'o', 'u'].filter((v) => !inWord.has(v) && !decoys.includes(v)));
    decoys.push(...vowels.slice(0, 2 - decoys.length));
  }
  const crates: Crate[] = [
    ...entry.graphemes.map((g, i) => ({ id: i, text: g.g, decoy: false })),
    ...decoys.map((d, i) => ({ id: 100 + i, text: d, decoy: true })),
  ];
  return shuffle(crates);
}

function soundsLabel(n: number): string {
  return n === 1 ? '1 sound' : `${n} sounds`;
}

/** Numberblocks-style carriage colours (the heart carriage is always gold). */
const CAR_COLORS = ['#ff5b5b', '#3399ff', '#3fc75a', '#ff9a2e', '#a970ff', '#ff6fb5'];

const COUNT_PROMPT = 'Tap the bell once for each sound you hear!';

/** Friendly gold bell (SVG, so it matches the block art rather than an emoji). */
function Bell({ face = true }: { face?: boolean }) {
  return (
    <svg className="st-bell-svg" viewBox="0 0 100 100" aria-hidden>
      <circle cx="50" cy="13" r="7" fill="#ffd23f" stroke="#8a5a00" strokeWidth="4" />
      <circle cx="50" cy="84" r="8.5" fill="#e07b00" stroke="#8a5a00" strokeWidth="4" />
      <path
        d="M50 19 C29 19 25 37 25 55 L18 70 Q15 77 24 77 L76 77 Q85 77 82 70 L75 55 C75 37 71 19 50 19 Z"
        fill="#ffc61a"
        stroke="#8a5a00"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M36 32 Q31 43 31 56" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="5" strokeLinecap="round" />
      <path d="M22 70 L78 70" stroke="#e8a400" strokeWidth="4" strokeLinecap="round" />
      {face && (
        <>
          <circle cx="42" cy="49" r="3.6" fill="#3a2600" />
          <circle cx="58" cy="49" r="3.6" fill="#3a2600" />
          <circle cx="36" cy="58" r="3.5" fill="#ff8a8a" opacity="0.7" />
          <circle cx="64" cy="58" r="3.5" fill="#ff8a8a" opacity="0.7" />
          <path d="M44 58 Q50 64 56 58" fill="none" stroke="#3a2600" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

/** Steam engine drawn like the Number Train engine in the family's Numberblocks game. */
function Engine() {
  return (
    <div className="st-engine" aria-hidden>
      <svg viewBox="0 0 120 100">
        <rect x="70" y="10" width="40" height="52" rx="6" fill="#E2363C" stroke="#7a1b1f" strokeWidth="3" />
        <rect x="78" y="18" width="24" height="20" rx="4" fill="#bfe9ff" stroke="#7a1b1f" strokeWidth="3" />
        <rect x="10" y="34" width="64" height="40" rx="8" fill="#3399FF" stroke="#174a87" strokeWidth="3" />
        <rect x="20" y="16" width="14" height="20" rx="3" fill="#444" stroke="#222" strokeWidth="3" />
        <rect x="4" y="62" width="110" height="14" rx="6" fill="#FFE600" stroke="#9a8a00" strokeWidth="3" />
        <circle className="st-engine-wheel" cx="28" cy="82" r="12" fill="#333" stroke="#111" strokeWidth="3" />
        <circle cx="28" cy="82" r="4" fill="#ccc" />
        <circle className="st-engine-wheel" cx="88" cy="82" r="12" fill="#333" stroke="#111" strokeWidth="3" />
        <circle cx="88" cy="82" r="4" fill="#ccc" />
        <circle cx="84" cy="27" r="3.5" fill="#111" />
        <circle cx="94" cy="27" r="3.5" fill="#111" />
        <path d="M 82 33 Q 89 38 96 33" stroke="#111" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </svg>
      <span className="st-smoke s1" />
      <span className="st-smoke s2" />
      <span className="st-smoke s3" />
    </div>
  );
}

export function SoundTrain({ words, onFinish, onExit }: GameProps) {
  const [idx, setIdx] = useState(0);
  const [prompt, setPrompt] = useState(COUNT_PROMPT);
  const [mood, setMood] = useState<Mood>('happy');
  const firstTryCount = useRef(0);
  const finished = useRef(false);

  // Stop any speech when leaving the game.
  useEffect(() => () => stopSpeech(), []);

  const onStatus = useCallback((p: string | null, m: Mood) => {
    if (p !== null) setPrompt(p);
    setMood(m);
  }, []);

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
      setPrompt(COUNT_PROMPT);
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
      prompt={prompt}
      progress={{ current, total: words.length }}
      onExit={onExit}
      onReplay={() => sayWord(entry.word, entry.sentence)}
    >
      <Round key={current} entry={entry} onStatus={onStatus} onDone={handleDone} />
    </GameShell>
  );
}

type Step = 'count' | 'counted' | 'load' | 'lights' | 'leaving' | 'gone';

interface RoundProps {
  entry: WordEntry;
  /** Update the prompt pill (null = keep it) and the helper friend's mood. */
  onStatus: (prompt: string | null, mood: Mood) => void;
  onDone: (firstTry: boolean) => void;
}

function Round({ entry, onStatus, onDone }: RoundProps) {
  const n = entry.graphemes.length;
  const [step, setStep] = useState<Step>('count');
  const [rings, setRings] = useState(0);
  const [ringAnim, setRingAnim] = useState(0);
  const [crates] = useState(() => makeCrates(entry));
  const [filled, setFilled] = useState(0);
  const [used, setUsed] = useState<number[]>([]);
  const [tried, setTried] = useState<number[]>([]);
  const [wobble, setWobble] = useState<number | null>(null);
  const [slotWrongs, setSlotWrongs] = useState(0);
  const [lit, setLit] = useState(-1);
  const [coach, setCoach] = useState<{ text: string; good: boolean } | null>(null);
  const wrongs = useRef(0);
  const firstWrong = useRef<string | undefined>(undefined);
  const advanced = useRef(false);
  const later = useLater();

  // Say the word + sentence when the round starts. (StrictMode re-run just restarts the same speech.)
  useEffect(() => {
    sayWord(entry.word, entry.sentence);
  }, [entry]);

  // ---------- Step 1: count the sounds ----------
  const ring = () => {
    if (step !== 'count' || rings >= MAX_RINGS) return;
    sfx('chime');
    setRings(rings + 1);
    setRingAnim((k) => k + 1);
  };

  const resetRings = () => {
    if (step !== 'count') return;
    sfx('tap');
    setRings(0);
  };

  const checkCount = () => {
    if (step !== 'count' || rings === 0) return;
    const ok = rings === n;
    setStep('counted');
    if (ok) {
      sfx('correct');
      onStatus('Great counting!', 'cheer');
      setCoach({ text: `Yes! ${soundsLabel(n)}!`, good: true });
      speak(`Yes! ${entry.word} has ${soundsLabel(n)}.`);
    } else {
      sfx('pop');
      onStatus('Let’s count together!', 'think');
      setCoach({ text: `Listen again: it has ${soundsLabel(n)}.`, good: false });
      speak(`${entry.word} has ${soundsLabel(n)}.`);
    }
  };

  const startLoading = () => {
    if (step !== 'counted') return;
    sfx('tap');
    setCoach(null);
    setStep('load');
    onStatus('Load the letters for each sound!', 'happy');
    speak(`Now load the letters for ${entry.word}.`);
  };

  // ---------- Step 2: load the train ----------
  const depart = () => {
    sfx('whistle');
    setStep('lights');
    onStatus('Toot toot!', 'cheer');
    entry.graphemes.forEach((g, i) => {
      later(() => {
        setLit(i);
        tryClip(g.soundKey);
      }, LIGHT_START_MS + i * LIGHT_STEP_MS);
    });
    const lightsDone = LIGHT_START_MS + n * LIGHT_STEP_MS;
    later(() => {
      speak(entry.word);
      setStep('leaving');
    }, lightsDone);
    later(() => setStep('gone'), lightsDone + DEPART_MS);
  };

  const tapCrate = (crate: Crate) => {
    if (step !== 'load' || used.includes(crate.id) || tried.includes(crate.id)) return;
    const need = entry.graphemes[filled];
    if (!need) return;
    if (crate.text === need.g) {
      sfx('pop');
      setUsed([...used, crate.id]);
      setSlotWrongs(0);
      const nextFilled = filled + 1;
      setFilled(nextFilled);
      if (nextFilled >= n) {
        const correct = wrongs.current === 0;
        recordResult({ wordId: entry.id, game: GAME_ID, kind: 'practice', correct, answer: firstWrong.current });
        setCoach({ text: correct ? 'All aboard! 🎉' : 'All aboard! You did it!', good: true });
        depart();
      } else {
        onStatus(null, 'happy');
        if (coach && !coach.good) setCoach(null);
      }
      return;
    }

    // Wrong crate: gentle.
    sfx('wrong');
    onStatus(null, 'think');
    wrongs.current += 1;
    if (firstWrong.current === undefined) firstWrong.current = crate.text;
    setWobble(crate.id);
    later(() => setWobble((w) => (w === crate.id ? null : w)), 450);
    // Decoys are dimmed for good; a real crate tapped too early stays available for later.
    if (crate.decoy) setTried([...tried, crate.id]);
    const sw = slotWrongs + 1;
    setSlotWrongs(sw);
    if (wrongs.current === 1) {
      if (crate.decoy) {
        const rule = PATTERNS[entry.pattern].rule;
        setCoach({ text: rule, good: false });
        speak(speakable(rule));
      } else {
        setCoach({ text: 'Which sound comes next?', good: false });
        speak(`Which sound comes next? ${entry.word}.`);
      }
    } else if (sw >= 2) {
      setCoach({ text: 'Look for the glowing crate!', good: false });
      speak('Look for the glowing crate!');
    }
  };

  // The crate to glow after 2 wrong tries on the same carriage.
  const need = entry.graphemes[filled];
  const hintId =
    step === 'load' && slotWrongs >= 2 && need
      ? crates.find((c) => c.text === need.g && !used.includes(c.id) && !tried.includes(c.id))?.id
      : undefined;

  const next = () => {
    if (advanced.current) return;
    advanced.current = true;
    sfx('tap');
    onDone(wrongs.current === 0);
  };

  const coachZone = (
    <div className="st-coach-zone">
      {coach && (
        <div key={coach.text} className={coach.good ? 'coach good anim-pop' : 'coach anim-pop'}>
          {coach.text}
        </div>
      )}
    </div>
  );

  // ---------- Render: step 1 (bells) ----------
  if (step === 'count' || step === 'counted') {
    const shown = step === 'counted' ? n : rings;
    return (
      <div className="st-round">
        <div className="play-panel st-panel">
          <div className="st-picture anim-bounce" aria-hidden>
            {entry.emoji}
          </div>
          <div className="st-bells" aria-label={`${shown} bells`}>
            {shown === 0 && (
              <span className="st-bell st-bell-ghost" aria-hidden>
                <Bell face={false} />
              </span>
            )}
            {Array.from({ length: shown }, (_, i) => (
              <span
                key={`${step}-${i}`}
                className={step === 'counted' ? 'st-bell lit' : 'st-bell anim-pop'}
                style={step === 'counted' ? { animationDelay: `${i * 0.25}s` } : undefined}
              >
                <Bell />
              </span>
            ))}
          </div>
          {coachZone}
        </div>

        <div className="answer-row st-answers st-answers-tall">
          {step === 'count' ? (
            <div className="st-count-controls">
              <button className="st-reset" aria-label="Start counting again" onClick={resetRings} disabled={rings === 0}>
                <svg viewBox="0 0 24 24" aria-hidden>
                  <path d="M4 12a8 8 0 1 0 2.4-5.7" />
                  <path d="M4 4v5h5" />
                </svg>
              </button>
              <button className="st-bell-btn" aria-label="Ring the bell" onClick={ring}>
                <span key={ringAnim} className={ringAnim > 0 ? 'st-bell-big st-swing' : 'st-bell-big'}>
                  <Bell />
                </span>
                <span className="st-ring-count">{rings}</span>
              </button>
              <button className="big-button again st-done" onClick={checkCount} disabled={rings === 0}>
                Done ✓
              </button>
            </div>
          ) : (
            <button className="big-button next st-go anim-pop" onClick={startLoading}>
              Load the train 🚂
            </button>
          )}
        </div>
      </div>
    );
  }

  // ---------- Render: done (word with one box per sound) ----------
  if (step === 'gone') {
    return (
      <div className="st-round">
        <div className="play-panel st-panel">
          <div className="st-picture anim-bounce" aria-hidden>
            {entry.emoji}
          </div>
          <div className="st-word anim-pop">
            <HeartWord entry={entry} mode="sounds" size="xl" />
          </div>
          <div className="st-coach-zone">
            <div className="coach good anim-pop">{soundsLabel(n)}!</div>
          </div>
        </div>
        <div className="answer-row st-answers">
          <button className="big-button next st-next anim-pop" onClick={next}>
            Next ➜
          </button>
        </div>
      </div>
    );
  }

  // ---------- Render: step 2 (load the train) ----------
  const trainClass = ['st-train'];
  if (step === 'leaving') trainClass.push('leaving');
  if (step === 'lights' || step === 'leaving') trainClass.push('chuff');
  let colorIdx = 0;

  return (
    <div className="st-round">
      <div className="play-panel st-panel">
        <div className="st-picture st-picture-sm anim-bounce" aria-hidden>
          {entry.emoji}
        </div>
        <div className="st-track">
          <div className={trainClass.join(' ')}>
            <Engine />
            {entry.graphemes.map((g, i) => {
              const color = g.heart ? '#ffc61a' : CAR_COLORS[colorIdx++ % CAR_COLORS.length];
              const isFull = i < filled;
              const cls = ['st-car'];
              if (g.heart) cls.push('heart');
              cls.push(isFull ? 'full' : 'empty');
              if (step === 'load' && i === filled) cls.push('next');
              if (i <= lit) cls.push('lit');
              if (i === lit && step === 'lights') cls.push('ringing');
              const style = { '--c': color, '--len': g.g.length } as CSSProperties;
              return (
                <div key={i} className={cls.join(' ')} style={style}>
                  {g.g.length >= 2 && (
                    <span className="st-car-label">
                      {g.heart && (
                        <span className="st-label-heart" aria-hidden>
                          ♥{' '}
                        </span>
                      )}
                      <span className="st-nobr">{g.g.length} letters,</span> <span className="st-nobr">1 sound</span>
                    </span>
                  )}
                  {g.heart && g.g.length < 2 && (
                    <span className="st-heart" aria-hidden>
                      ♥
                    </span>
                  )}
                  {isFull ? (
                    <span key="l" className="st-car-letters anim-pop">
                      {g.g}
                    </span>
                  ) : (
                    <span className="st-car-empty">?</span>
                  )}
                  <span className="st-wheel left" aria-hidden />
                  <span className="st-wheel right" aria-hidden />
                </div>
              );
            })}
          </div>
          <div className="st-rails" aria-hidden />
        </div>
        {coachZone}
      </div>

      <div className={crates.length > 4 ? 'answer-row st-answers st-crates many' : 'answer-row st-answers st-crates'}>
        {step === 'load' &&
          crates.map((c) => {
            if (used.includes(c.id)) return <span key={c.id} className="st-crate-gap" aria-hidden />;
            const isTried = tried.includes(c.id);
            const cls = ['choice', 'st-crate'];
            if (isTried) cls.push('tried');
            if (wobble === c.id) cls.push('anim-wobble');
            if (hintId === c.id) cls.push('st-hint');
            return (
              <button key={c.id} className={cls.join(' ')} disabled={isTried} onClick={() => tapCrate(c)}>
                {c.text}
              </button>
            );
          })}
      </div>
    </div>
  );
}
