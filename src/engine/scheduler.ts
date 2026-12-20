import type { WordEntry } from '../types';
import { shuffle } from './chunker';
import { getWordProgress, isMastered } from './progress';

/**
 * Pick the words to practise now.
 * Priority: not mastered > due for review > low Leitner box > not seen recently.
 * When the dictation is close (≤ 3 days), unmastered list words always come first.
 */
export function pickWords(pool: WordEntry[], n: number, dictationInDays: number | null = null): WordEntry[] {
  if (pool.length === 0) return [];
  const now = Date.now();
  const urgent = dictationInDays !== null && dictationInDays >= 0 && dictationInDays <= 3;
  const scored = shuffle(pool).map((w) => {
    const p = getWordProgress(w.id);
    const mastered = isMastered(p);
    const due = p.nextReviewAt <= now;
    let score = 0;
    if (!mastered) score += urgent ? 100 : 40;
    if (due) score += 30;
    if (p.mistakes.length > 0 && !mastered) score += 25; // mistake magnets come back sooner
    score += (5 - p.box) * 5;
    score += Math.min(10, (now - p.lastSeenAt) / 3_600_000); // hours since seen, capped
    return { w, score };
  });
  scored.sort((a, b) => b.score - a.score);
  const picked = scored.slice(0, Math.min(n, pool.length)).map((s) => s.w);
  // If the pool is smaller than n, repeat words so the game still has n rounds.
  while (picked.length < n && pool.length > 0) picked.push(picked[picked.length % pool.length]);
  return shuffle(picked);
}

/** Share of rounds that use the homework words when family words are mixed in. */
const HOMEWORK_SHARE = 0.6;

/**
 * Homework words + more words from the same families.
 * About 60% of rounds are homework words (all of them when the dictation is ≤ 3 days away); the rest are family words.
 */
export function pickMixed(homework: WordEntry[], extras: WordEntry[], n: number, dictationInDays: number | null = null): WordEntry[] {
  const urgent = dictationInDays !== null && dictationInDays >= 0 && dictationInDays <= 3;
  if (extras.length === 0 || urgent || homework.length === 0) return pickWords(homework.length ? homework : extras, n, dictationInDays);
  const fromHomework = Math.min(homework.length, Math.max(1, Math.ceil(n * HOMEWORK_SHARE)));
  const a = pickWords(homework, fromHomework, dictationInDays);
  const b = pickWords(extras, n - fromHomework, dictationInDays);
  return shuffle([...a, ...b]);
}
