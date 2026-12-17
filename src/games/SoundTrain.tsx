import { useCallback, useEffect, useRef, useState } from 'react';
import { GameShell } from '../components/GameShell';
import { HeartWord } from '../components/HeartWord';
import { PATTERNS } from '../data/patterns';
import { playClip, sayWord, sfx, speak, stopSpeech } from '../engine/audio';
import { shuffle } from '../engine/chunker';
import { recordResult } from '../engine/progress';
import type { GameProps, WordEntry } from '../types';
import './SoundTrain.css';

const GAME_ID = 'sound-train';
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

export function SoundTrain({ words, onFinish, onExit }: GameProps) {
  const [idx, setIdx] = useState(0);
  const firstTryCount = useRef(0);
  const finished = useRef(false);

  // Stop any speech when leaving the game.
  useEffect(() => () => stopSpeech(), []);

  if (words.length === 0) {
    return (
      <GameShell title="Sound Train" emoji="🚂" onExit={onExit}>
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
      title="Sound Train"
      emoji="🚂"
      progress={{ current, total: words.length }}
      onExit={onExit}
      onReplay={() => sayWord(entry.word, entry.sentence)}
    >
      <Round key={current} entry={entry} onDone={handleDone} />
    </GameShell>
  );
}

type Step = 'count' | 'counted' | 'load' | 'lights' | 'leaving' | 'gone';

function Round({ entry, onDone }: { entry: WordEntry; onDone: (firstTry: boolean) => void }) {
  const n = entry.graphemes.length;
  const [step, setStep] = useState<Step>('count');
  const [rings, setRings] = useState(0);
  const [ringAnim, setRingAnim] = useState(0);
  const [countOk, setCountOk] = useState(false);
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
    setCountOk(ok);
    setStep('counted');
    if (ok) {
      sfx('correct');
      setCoach({ text: `Yes! ${soundsLabel(n)}!`, good: true });
      speak(`Yes! ${entry.word} has ${soundsLabel(n)}.`);
    } else {
      sfx('pop');
      setCoach({ text: `Listen again: it has ${soundsLabel(n)}.`, good: false });
      speak(`${entry.word} has ${soundsLabel(n)}.`);
    }
  };

  const startLoading = () => {
    if (step !== 'counted') return;
    sfx('tap');
    setCoach(null);
    setStep('load');
    speak(`Now load the letters for ${entry.word}.`);
  };

  // ---------- Step 2: load the train ----------
  const depart = () => {
    sfx('whistle');
    setStep('lights');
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
      } else if (coach && !coach.good) {
        setCoach(null);
      }
      return;
    }

    // Wrong crate: gentle.
    sfx('wrong');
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

  // ---------- Render ----------
  if (step === 'count' || step === 'counted') {
    const shown = step === 'counted' ? n : rings;
    return (
      <div className="st-round">
        <div className="st-emoji anim-bounce" aria-hidden>
          {entry.emoji}
        </div>
        <div className="st-prompt">
          {step === 'count' ? 'Tap the bell once for each sound you hear!' : countOk ? 'Great counting!' : 'Let’s count together!'}
        </div>

        <div className="st-bells" aria-label={`${shown} bells`}>
          {shown === 0 && <span className="st-bell-empty">…</span>}
          {Array.from({ length: shown }, (_, i) => (
            <span
              key={`${step}-${i}`}
              className={step === 'counted' ? 'st-bell lit anim-pop' : 'st-bell anim-pop'}
              style={step === 'counted' ? { animationDelay: `${i * 0.25}s` } : undefined}
            >
              🔔
            </span>
          ))}
        </div>

        {step === 'count' ? (
          <div className="st-count-controls">
            <button className="icon-btn" aria-label="Start counting again" onClick={resetRings} disabled={rings === 0}>
              ↺
            </button>
            <button key={ringAnim} className="st-bell-btn" aria-label="Ring the bell" onClick={ring}>
              <span className={ringAnim > 0 ? 'st-swing' : undefined}>🔔</span>
              <span className="st-ring-count">{rings}</span>
            </button>
            <button className="big-btn good" onClick={checkCount} disabled={rings === 0}>
              Done ✓
            </button>
          </div>
        ) : (
          <>
            {coach && <div className={coach.good ? 'coach good anim-pop' : 'coach anim-pop'}>{coach.text}</div>}
            <button className="big-btn primary anim-pop" onClick={startLoading}>
              Load the train 🚂
            </button>
          </>
        )}
      </div>
    );
  }

  if (step === 'gone') {
    return (
      <div className="st-round">
        <div className="st-emoji anim-bounce" aria-hidden>
          {entry.emoji}
        </div>
        <div className="anim-pop">
          <HeartWord entry={entry} mode="sounds" size="xl" />
        </div>
        <div className="coach good anim-pop">{soundsLabel(n)}!</div>
        <button className="big-btn primary st-next anim-pop" onClick={next}>
          Next ➜
        </button>
      </div>
    );
  }

  const trainClass = ['st-train'];
  if (step === 'leaving') trainClass.push('leaving');
  if (step === 'lights' || step === 'leaving') trainClass.push('chuff');

  return (
    <div className="st-round">
      <div className="st-prompt">{step === 'load' ? 'Load the letters for each sound!' : 'Toot toot!'}</div>

      <div className="st-track">
        <div className={trainClass.join(' ')}>
          <div className="st-engine" aria-hidden>
            <span className="st-smoke">💨</span>
            <span className="st-engine-body">🚂</span>
          </div>
          {entry.graphemes.map((g, i) => {
            const cls = ['st-car'];
            if (g.heart) cls.push('heart');
            if (i < filled) cls.push('full');
            if (step === 'load' && i === filled) cls.push('next');
            if (i <= lit) cls.push('lit');
            if (i === lit && step === 'lights') cls.push('ringing');
            return (
              <div key={i} className={cls.join(' ')}>
                {g.heart && (
                  <span className="st-heart" aria-hidden>
                    ♥
                  </span>
                )}
                <div className="st-car-box">
                  {i < filled ? (
                    <span className="st-car-letters anim-pop">{g.g}</span>
                  ) : (
                    <span className="st-car-empty">?</span>
                  )}
                </div>
                {g.g.length >= 2 && <div className="st-car-label">{g.g.length} letters, 1 sound</div>}
                <div className="st-wheels" aria-hidden>
                  <span className="st-wheel" />
                  <span className="st-wheel" />
                </div>
              </div>
            );
          })}
        </div>
        <div className="st-rails" aria-hidden />
      </div>

      {coach && <div className={coach.good ? 'coach good anim-pop' : 'coach anim-pop'}>{coach.text}</div>}

      {step === 'load' && (
        <div className="st-crates">
          {crates.map((c) => {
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
      )}
    </div>
  );
}
