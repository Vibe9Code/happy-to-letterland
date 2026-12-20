import { useEffect, useState } from 'react';
import { PATTERNS } from '../data/patterns';
import { speak, stopSpeech } from '../engine/audio';
import type { WordEntry } from '../types';

/** Shared helpers for the games: safe speech, coaching lines and a cancellable timer/speech sequencer. */

export interface Coach {
  /** Shown in the bubble (may contain display-only sound labels like /oi/) */
  show: string;
  /** Spoken (no slash-labels, no isolated letter groups) */
  say: string;
}

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four'];

/** Speakable stand-ins for display-only sound labels. Unknown labels become "that sound". */
export const SAY_SOUND: Record<string, string> = {
  aw: 'aw',
  oo: 'oo',
  yoo: 'you',
  eye: 'eye',
  oi: 'oy',
  ow: 'ow',
  er: 'er',
  ar: 'ar',
  or: 'or',
  oh: 'oh',
  ay: 'ay',
  air: 'air',
  shun: 'shun',
  zhun: 'zhun',
  cher: 'cher',
  ee: 'long e',
  a: 'short a',
  e: 'short e',
  i: 'short i',
  o: 'short o',
  u: 'short u',
};

/** "c, o, i, n" — letter names, safe for TTS. */
export function letters(s: string): string {
  return s.toLowerCase().split('').join(', ');
}

/** Make data text (coaching lines, rules) speakable: "/oi/" → "oy", "short /e/" → "short e". */
export function speechText(s: string): string {
  return s.replace(/(short )?\/([a-z]+)\//gi, (_m, _short: string | undefined, key: string) => SAY_SOUND[key.toLowerCase()] ?? 'that sound');
}

/** A targeted coaching line for a wrong spelling: her exact mistake → the word's own line → the missing heart part → the rule. */
export function coachFor(entry: WordEntry, typed: string): Coach {
  const word = entry.word.toLowerCase();
  const custom = entry.coaching?.[typed];
  if (custom) return { show: custom, say: speechText(custom) };

  const lastIdx = entry.graphemes.length - 1;
  const missingIdx = entry.graphemes.findIndex((g) => g.heart && !typed.includes(g.g.toLowerCase()));
  const missing = missingIdx >= 0 ? entry.graphemes[missingIdx] : undefined;
  if (missing) {
    // A silent Magic E (bank arches) or an auto-chunked final e.
    if (missing.g === 'e' && missingIdx === lastIdx && entry.graphemes.length > 1) {
      return {
        show: `Don't forget the Magic E at the end of ${entry.word}!`,
        say: `Don't forget the magic e at the end of ${entry.word}! ${letters(word)}.`,
      };
    }
    if (entry.pattern === 'wa' && missing.g === 'a') {
      return { show: `After w, use a! ${letters(word)}.`, say: `After w, use the letter a. ${letters(word)}.` };
    }
    const g = missing.g.toLowerCase();
    const n = g.length;
    const said = SAY_SOUND[missing.soundKey];
    const phrase = said ? `the ${said} sound` : 'one sound';
    if (n === 1) {
      return {
        show: `The ${missing.sound} sound in ${entry.word} is spelled with ${g}.`,
        say: `In ${entry.word}, ${phrase} is spelled with the letter ${g}. ${letters(word)}.`,
      };
    }
    return {
      show: `The ${missing.sound} sound in ${entry.word} needs ${n} letters: ${letters(g)}.`,
      say: `In ${entry.word}, ${phrase} needs ${NUMBER_WORDS[n] ?? n} letters: ${letters(g)}. ${letters(word)}.`,
    };
  }

  const rule = (PATTERNS[entry.pattern] ?? PATTERNS.custom).rule;
  return { show: rule, say: `${speechText(rule)} ${letters(word)}.` };
}

export interface Sequencer {
  next(): void;
  later(fn: () => void, ms: number): void;
  /** Speak, then run `fn` once when speech ends (or after a length-based fallback — iOS sometimes skips onend). */
  speakThen(text: string, fn: () => void): void;
}

/**
 * Timers + "speak then do" with one cancel switch. `next()` invalidates every pending
 * timer and speech callback, so a cancelled utterance's onend can never advance the game.
 * StrictMode-safe: the mount effect re-arms after the simulated unmount.
 */
export function useSequencer(): Sequencer {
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

/** Unique words (a list might repeat one). */
export function dedupe(words: WordEntry[]): WordEntry[] {
  const seen = new Set<string>();
  return words.filter((w) => (seen.has(w.id) ? false : (seen.add(w.id), true)));
}
