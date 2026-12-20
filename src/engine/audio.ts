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

/** Female English voices, best first (Apple, Google, Microsoft). Enhanced/Premium versions win over plain ones. */
const FEMALE_VOICES = [
  'Serena', 'Kate', 'Stephanie', 'Martha', 'Google UK English Female', 'Libby', 'Sonia', 'Maisie', 'Hazel', 'Mia',
  'Samantha', 'Ava', 'Allison', 'Susan', 'Zoe', 'Nicky', 'Karen', 'Moira', 'Tessa', 'Fiona', 'Veena', 'Catherine',
  'Google US English', 'Jenny', 'Aria', 'Zira', 'Natasha',
];
/** Never auto-pick these (male voices). */
const MALE_VOICES = ['Daniel', 'Arthur', 'Oliver', 'Fred', 'Alex', 'Tom', 'Aaron', 'Rishi', 'Gordon', 'Lee', 'Evan', 'Nathan', 'Male', 'George', 'Ryan', 'Guy', 'David', 'Mark', 'Thomas', 'William', 'James'];

let chosenVoiceName = '';

function isEnglish(v: SpeechSynthesisVoice): boolean {
  return v.lang.replace('_', '-').toLowerCase().startsWith('en');
}

function quality(v: SpeechSynthesisVoice): number {
  return /premium/i.test(v.name) ? 2 : /enhanced/i.test(v.name) ? 1 : 0;
}

/** All English voices on this device, female ones first (for the grown-ups voice picker). */
export function englishVoices(): SpeechSynthesisVoice[] {
  if (typeof speechSynthesis === 'undefined') return [];
  const rank = (v: SpeechSynthesisVoice) => {
    const i = FEMALE_VOICES.findIndex((n) => v.name.includes(n));
    return i < 0 ? 999 : i * 3 - quality(v);
  };
  return speechSynthesis
    .getVoices()
    .filter(isEnglish)
    .sort((a, b) => rank(a) - rank(b));
}

export function isFemaleVoice(v: SpeechSynthesisVoice): boolean {
  return FEMALE_VOICES.some((n) => v.name.includes(n)) && !MALE_VOICES.some((n) => new RegExp(`\\b${n}\\b`).test(v.name));
}

function pickVoice(): SpeechSynthesisVoice | null {
  const voices = englishVoices();
  if (chosenVoiceName) {
    const chosen = voices.find((v) => v.name === chosenVoiceName);
    if (chosen) return chosen;
  }
  // British female first, then any female English voice, then anything not known to be male.
  const female = voices.filter(isFemaleVoice);
  const gbFemale = female.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith('en-gb'));
  const best = (list: SpeechSynthesisVoice[]) => [...list].sort((a, b) => quality(b) - quality(a))[0];
  return (
    best(gbFemale) ??
    best(female) ??
    voices.find((v) => !MALE_VOICES.some((n) => v.name.includes(n))) ??
    voices[0] ??
    null
  );
}

/** Grown-ups can choose a voice by name ('' = automatic: a woman's voice). */
export function setVoiceName(name: string): void {
  chosenVoiceName = name;
  voice = pickVoice();
}

/** Name of the voice being used now (for the grown-ups screen). */
export function currentVoiceName(): string {
  return voice?.name ?? '';
}

if (typeof speechSynthesis !== 'undefined') {
  voice = pickVoice();
  speechSynthesis.addEventListener?.('voiceschanged', () => {
    voice = pickVoice();
  });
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
  if (!voice) voice = pickVoice();
  if (voice) {
    u.voice = voice;
    u.lang = voice.lang;
  } else u.lang = 'en-GB';
  u.rate = opts.rate ?? 0.85;
  // If no woman's voice exists on this device, lift the pitch a little so it sounds softer.
  u.pitch = voice && isFemaleVoice(voice) ? 1.05 : 1.25;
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
export function spellOut(word: string, opts: SpeakOptions = {}): void {
  speak(word.split('').join(', '), { rate: 0.7, ...opts });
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

export type Sfx = 'correct' | 'wrong' | 'tap' | 'pop' | 'chime' | 'win' | 'whistle' | 'squeak' | 'boing' | 'boom' | 'burp' | 'whoosh';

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

/** A pitch slide (squeaks, boings, whooshes). */
function slide(from: number, to: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.14): void {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  const t0 = ctx.currentTime + start;
  o.type = type;
  o.frequency.setValueAtTime(from, t0);
  o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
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
    case 'squeak':
      slide(900, 1800, 0, 0.12, 'sine', 0.12);
      slide(1700, 1100, 0.12, 0.12, 'sine', 0.1);
      break;
    case 'boing':
      slide(180, 520, 0, 0.25, 'triangle', 0.16);
      break;
    case 'boom':
      slide(220, 50, 0, 0.45, 'sawtooth', 0.08);
      tone(80, 0, 0.35, 'triangle', 0.14);
      break;
    case 'burp':
      slide(140, 90, 0, 0.4, 'sawtooth', 0.07);
      break;
    case 'whoosh':
      slide(300, 1400, 0, 0.3, 'triangle', 0.06);
      break;
  }
}
