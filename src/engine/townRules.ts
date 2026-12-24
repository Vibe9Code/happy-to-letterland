import { hasModel, lookFor, SECRETS, type Secret } from '../data/town';
import type { WordEntry } from '../types';
import { shuffle } from './chunker';
import { pickWords } from './scheduler';
import type { PlacedThing } from './townState';

/**
 * Three things to wish for: at least one homework word, and words she does not have in town come first.
 * One of the others is preferably a word with its own cube model.
 */
export function pickWishes(homework: WordEntry[], extras: WordEntry[], have: Set<string>, days: number | null): WordEntry[] {
  const unique = [...new Map([...homework, ...extras].map((w) => [w.id, w])).values()];
  const fresh = (list: WordEntry[]) => list.filter((w) => !have.has(w.id));
  const hw = fresh(homework);
  const out = pickWords(hw.length ? hw : homework, 1, days);
  const add = (pool: WordEntry[]) => {
    const open = pool.filter((w) => !out.some((o) => o.id === w.id));
    out.push(...pickWords(open, Math.min(1, open.length), days));
  };
  const rest = fresh(unique).length >= 3 ? fresh(unique) : unique;
  add(rest.filter((w) => hasModel(w.id)));
  while (out.length < Math.min(3, unique.length)) {
    const before = out.length;
    add(rest);
    if (out.length === before) add(unique);
  }
  return shuffle(out);
}

export interface SecretHit {
  secret: Secret;
  a: string;
  b: string;
}

/** Pairs of neighbours that match a secret (only those touching `uid`, when given). */
export function neighbours(items: PlacedThing[], uid?: string): SecretHit[] {
  const found: SecretHit[] = [];
  for (const x of items) {
    for (const y of items) {
      if (x.land !== y.land || Math.abs(x.x - y.x) + Math.abs(x.z - y.z) !== 1 || Math.abs(x.y - y.y) > 1) continue;
      if (uid && x.uid !== uid && y.uid !== uid) continue;
      const secret = SECRETS.find((s) => s.a === lookFor(x.id).key && s.b === lookFor(y.id).key);
      if (secret) found.push({ secret, a: x.uid, b: y.uid });
    }
  }
  return found;
}
