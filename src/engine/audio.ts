/**
 * Audio: en-GB speech synthesis + tiny Web Audio sound effects.
 * iOS Safari only allows audio after a user gesture — call unlockAudio() on the first tap (App does this).
 */

let ctx: AudioContext | null = null;
let voice: SpeechSynthesisVoice | null = null;
let unlocked = false;
let muted = false;

/** Top-bar speaker toggle. Muting also stops anything speaking now. */
export function setMuted(m: boolean): void {
  muted = m;
  if (m && typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
}

const PREFERRED_VOICES = ['Daniel', 'Kate', 'Serena', 'Arthur', 'Martha', 'Stephanie', 'Google UK English Female', 'Google UK English Male'];

function pickVoice(): SpeechSynthesisVoice | null {
  if (typeof speechSynthesis === 'undefined') return null;
  const voices = speechSynthesis.getVoices();
  const gb = voices.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith('en-gb'));
  for (const name of PREFERRED_VOICES) {
    const v = gb.find((x) => x.name.includes(name));
    if (v) return v;
  }
  return gb[0] ?? voices.find((v) => v.lang.toLowerCase().startsWith('en')) ?? null;
}

if (typeof speechSynthesis !== 'undefined') {
  voice = pickVoice();
  speechSynthesis.onvoiceschanged = () => {
    voice = pickVoice();
  };
}

export function unlockAudio(): void {
  if (unlocked) return;
  unlocked = true;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    void ctx.resume();
  } catch {
    ctx = null;
  }
  // Prime speech synthesis inside the gesture (iOS).
  if (typeof speechSynthesis !== 'undefined') {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    speechSynthesis.speak(u);
  }
}

export interface SpeakOptions {
  rate?: number;
  /** Called when speech finishes (or immediately if speech is unavailable). */
  onEnd?: () => void;
}

/** Speak text in British English. Cancels anything already speaking. */
export function speak(text: string, opts: SpeakOptions = {}): void {
  if (muted || typeof speechSynthesis === 'undefined') {
    opts.onEnd?.();
    return;
  }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-GB';
  if (voice) u.voice = voice;
  u.rate = opts.rate ?? 0.85;
  u.pitch = 1.05;
  if (opts.onEnd) {
    const done = opts.onEnd;
    u.onend = () => done();
    u.onerror = () => done();
  }
  speechSynthesis.speak(u);
}

/** Say a word, then (optionally) its sentence, then the word again — classic dictation style. */
export function sayWord(word: string, sentence?: string): void {
  if (sentence && sentence !== word) speak(`${word}. ${sentence} ${word}.`);
  else speak(word);
}

/** Spell letters out slowly: "c, o, i, n". */
export function spellOut(word: string): void {
  speak(word.split('').join(', '), { rate: 0.7 });
}

export function stopSpeech(): void {
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
}

/** Play an optional recorded clip (e.g. public/audio/sounds/oi.mp3). Resolves false if missing. */
export function playClip(path: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (muted) return resolve(false);
    const a = new Audio(`${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`);
    a.onended = () => resolve(true);
    a.onerror = () => resolve(false);
    a.play().catch(() => resolve(false));
  });
}

type Sfx = 'correct' | 'wrong' | 'tap' | 'pop' | 'chime' | 'win' | 'whistle';

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.18): void {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, ctx.currentTime + start);
  g.gain.setValueAtTime(0.0001, ctx.currentTime + start);
  g.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
  o.connect(g).connect(ctx.destination);
  o.start(ctx.currentTime + start);
  o.stop(ctx.currentTime + start + dur + 0.05);
}

/** Cheerful synthesized sound effects (no files needed). The "wrong" sound is soft, never harsh. */
export function sfx(kind: Sfx): void {
  if (!ctx || muted) return;
  switch (kind) {
    case 'correct':
      tone(660, 0, 0.15);
      tone(880, 0.1, 0.25);
      break;
    case 'wrong':
      tone(330, 0, 0.18, 'triangle', 0.12);
      tone(262, 0.12, 0.25, 'triangle', 0.1);
      break;
    case 'tap':
      tone(520, 0, 0.08, 'sine', 0.1);
      break;
    case 'pop':
      tone(900, 0, 0.06, 'square', 0.06);
      break;
    case 'chime':
      tone(1046, 0, 0.4, 'sine', 0.12);
      tone(1318, 0.05, 0.4, 'sine', 0.08);
      break;
    case 'win':
      [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.12, 0.3));
      break;
    case 'whistle':
      tone(1200, 0, 0.25, 'sine', 0.12);
      tone(1500, 0.25, 0.35, 'sine', 0.12);
      break;
  }
}
