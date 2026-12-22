import type { WordEntry } from '../types';
import { shuffle } from './chunker';
import { getWordProgress, isMastered, localDate } from './progress';

const isUrgent = (days: number | null) => days !== null && days >= 0 && days <= 3;

function missedToday(w: WordEntry, today: string): boolean {
  return getWordProgress(w.id).mistakes.some((m) => localDate(m.at) === today);
}

/**
 * Pick the words to practise now.
 * Priority: not seen today > not mastered > due for review > low Leitner box > not seen recently.
 * At most `missedLimit` words she got wrong today come back in one go.
 * When the dictation is close (≤ 3 days), unmastered words always come first.
 */
export function pickWords(pool: WordEntry[], n: number, dictationInDays: number | null = null, missedLimit = 1): WordEntry[] {
  if (pool.length === 0 || n <= 0) return [];
  const now = Date.now();
  const today = localDate(now);
  const urgent = isUrgent(dictationInDays);
  const scored = shuffle(pool).map((w) => {
    const p = getWordProgress(w.id);
    const mastered = isMastered(p);
    let score = 0;
    if (!mastered) score += urgent ? 2000 : 40;
    if (p.nextReviewAt <= now) score += 30;
    if (p.mistakes.length > 0 && !mastered) score += 25; // mistake magnets come back sooner
    score += (5 - p.box) * 5;
    score += Math.min(10, (now - p.lastSeenAt) / 3_600_000); // hours since seen, capped
    if (p.lastSeenAt > 0 && localDate(p.lastSeenAt) === today) score -= 1000; // unseen words first
    return { w, score };
  });
  scored.sort((a, b) => b.score - a.score);
  const ranked = scored.map((s) => s.w);
  // Missed-today words: up to the limit come back first, the others wait at the end of the line.
  const missed = ranked.filter((w) => missedToday(w, today));
  const back = missed.slice(0, missedLimit);
  const later = missed.slice(missedLimit);
  const line = [...back, ...ranked.filter((w) => !missed.includes(w)), ...later];
  const picked = line.slice(0, Math.min(n, pool.length));
  // If the pool is smaller than n, repeat words so the game still has n rounds.
  while (picked.length < n) picked.push(picked[picked.length % pool.length]);
  return shuffle(picked);
}

/** Share of rounds that use the homework words: 40%, or 50% for a list of more than 6 words. */
const homeworkShare = (listLength: number) => (listLength > 6 ? 0.5 : 0.4);

/**
 * Homework words + more words from the same families, with no word twice in a game
 * (unless there are fewer words than rounds).
 * When the dictation is ≤ 3 days away, every unmastered homework word comes first.
 */
export function pickMixed(homework: WordEntry[], extras: WordEntry[], n: number, dictationInDays: number | null = null): WordEntry[] {
  const hw = [...new Map(homework.map((w) => [w.id, w])).values()];
  const urgent = isUrgent(dictationInDays);
  const first = urgent ? hw.filter((w) => !isMastered(getWordProgress(w.id))) : hw;
  const rounds = urgent || extras.length === 0 ? n : Math.max(1, Math.ceil(n * homeworkShare(hw.length)));
  const out = pickWords(first, Math.min(first.length, rounds), dictationInDays, urgent ? n : 1);

  const fill = (pool: WordEntry[]) => {
    const today = localDate();
    const allowed = out.some((w) => missedToday(w, today)) ? 0 : 1;
    const rest = pool.filter((w) => !out.some((o) => o.id === w.id));
    out.push(...pickWords(rest, Math.min(rest.length, n - out.length), dictationInDays, allowed));
  };
  // In a test week the mastered homework words are filler like any other.
  fill(urgent ? [...extras, ...hw.filter((w) => !first.includes(w))] : extras);
  fill(hw);
  if (out.length === 0) return [];
  const unique = out.length;
  while (out.length < n) out.push(out[out.length % unique]);
  return shuffle(out);
}
