import { PATTERNS } from '../data/patterns';
import { WORDS_BY_ID } from '../data/words';
import type { Grapheme, WordEntry } from '../types';

/** Multi-letter groups, longest first. Vowel teams are marked as heart parts. */
const GROUPS: { g: string; heart: boolean }[] = [
  ...['tch', 'igh', 'all', 'air', 'ear', 'eer', 'ure'].map((g) => ({ g, heart: g !== 'tch' })),
  ...['ch', 'sh', 'th', 'wh', 'ph', 'ck', 'ng', 'nk', 'll', 'ss', 'ff', 'zz', 'qu'].map((g) => ({ g, heart: false })),
  ...['ee', 'ea', 'ai', 'ay', 'oa', 'ow', 'ou', 'oi', 'oy', 'oo', 'ew', 'ue', 'ui', 'ie', 'ar', 'or', 'er', 'ir', 'ur', 'aw', 'au'].map(
    (g) => ({ g, heart: true }),
  ),
];

/** Greedy longest-match split of an unknown word into graphemes. */
export function autoGraphemes(word: string): Grapheme[] {
  const out: Grapheme[] = [];
  let i = 0;
  while (i < word.length) {
    const hit = GROUPS.find((x) => word.startsWith(x.g, i));
    const g = hit ? hit.g : word[i];
    out.push({ g, sound: `/${g}/`, soundKey: g, ...(hit?.heart ? { heart: true } : {}) });
    i += g.length;
  }
  // Magic-e: a final "e" after consonant+vowel is silent and tricky.
  const last = out[out.length - 1];
  if (word.length > 3 && last?.g === 'e') last.heart = true;
  return out;
}

/** Build a WordEntry for a word that is not in the bank (parent's custom weekly words). */
export function autoWordEntry(raw: string): WordEntry {
  const word = raw.trim().toLowerCase();
  const graphemes = autoGraphemes(word);
  let heartIdx = graphemes.findIndex((g) => g.heart);
  if (heartIdx < 0) heartIdx = graphemes.findIndex((g) => /[aeiouy]/.test(g.g));
  if (heartIdx < 0) heartIdx = 0;
  const before = graphemes.slice(0, heartIdx).map((g) => g.g).join('');
  const heart = graphemes[heartIdx]?.g ?? word;
  const after = graphemes.slice(heartIdx + 1).map((g) => g.g).join('');
  const teachChunks = [before, heart, after].filter((c) => c.length > 0);
  return {
    id: word,
    word,
    graphemes,
    teachChunks,
    heartChunk: before ? 1 : 0,
    pattern: 'custom',
    emoji: '⭐',
    sentence: word,
  };
}

/** Look up a word in the bank, or auto-build it. */
export function resolveWord(idOrWord: string): WordEntry {
  return WORDS_BY_ID[idOrWord] ?? autoWordEntry(idOrWord);
}

const VOWEL_SWAPS = ['a', 'e', 'i', 'o', 'u', 'ee', 'oo', 'ai', 'oa', 'y'];

/**
 * Chunk choices for Missing Letters: the correct heart chunk + (count-1) plausible wrong chunks, shuffled.
 * Never produces a full misspelled word — only the chunk.
 */
export function chunkChoices(entry: WordEntry, count = 4): string[] {
  const correct = entry.teachChunks[entry.heartChunk];
  const pool = [...PATTERNS[entry.pattern].chunkDistractors];
  if (pool.length < count - 1) {
    if (correct.length >= 2) pool.push(correct[0], correct.slice(0, -1), correct.split('').reverse().join(''));
    pool.push(...VOWEL_SWAPS);
  }
  const wrong = [...new Set(pool.filter((c) => c && c !== correct))].slice(0, count - 1);
  return shuffle([correct, ...wrong]);
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
