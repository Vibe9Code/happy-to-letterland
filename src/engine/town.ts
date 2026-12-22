import { awardStars, getState, starsFor, update, type AwardOutcome } from './progress';
import { PIECES } from '../data/town';
import { shuffle } from './chunker';
import type { TownState } from './townState';

/** Changes to Word Town. Every word or present goes into the toybox first, so nothing can be lost. */

/** Words between two star rewards. */
export const WORDS_PER_AWARD = 3;

const change = (fn: (t: TownState) => TownState) => update((s) => ({ ...s, town: fn(s.town) }));
const newUid = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** A spelled word becomes a thing. Every 3rd word also earns stars. */
export function addWish(id: string, firstTry: boolean): { uid: string; award: AwardOutcome | null } {
  const uid = newUid();
  change((t) => ({ ...t, toybox: [...t.toybox, { uid, id }], spelled: t.spelled + 1, clean: Math.min(3, t.clean + (firstTry ? 1 : 0)) }));
  const { spelled, clean } = getState().town;
  if (spelled % WORDS_PER_AWARD !== 0) return { uid, award: null };
  change((t) => ({ ...t, clean: 0 }));
  return { uid, award: awardStars(starsFor(clean, WORDS_PER_AWARD), 'word-town') };
}

/** Open a present: a surprise builder piece (the kinds she has fewest of come first). */
export function openGift(): { uid: string; id: string } | null {
  const t = getState().town;
  if (t.gifts <= 0) return null;
  const have = [...t.items, ...t.toybox].map((x) => x.id);
  const count = (name: string) => have.filter((id) => id === `piece:${name}`).length;
  const [name] = shuffle(Object.keys(PIECES)).sort((a, b) => count(a) - count(b));
  const thing = { uid: newUid(), id: `piece:${name}` };
  change((town) => ({ ...town, gifts: town.gifts - 1, toybox: [...town.toybox, thing] }));
  return thing;
}

/** Put a thing on a free cell (from the toybox, or move it). */
export function placeThing(uid: string, x: number, z: number): void {
  change((t) => {
    const thing = t.items.find((i) => i.uid === uid) ?? t.toybox.find((i) => i.uid === uid);
    if (!thing || t.items.some((i) => i.uid !== uid && i.x === x && i.z === z)) return t;
    const rot = 'rot' in thing ? (thing.rot as number) : 0;
    return {
      ...t,
      items: [...t.items.filter((i) => i.uid !== uid), { uid, id: thing.id, x, z, rot }],
      toybox: t.toybox.filter((i) => i.uid !== uid),
    };
  });
}

export function turnThing(uid: string): void {
  change((t) => ({ ...t, items: t.items.map((i) => (i.uid === uid ? { ...i, rot: (i.rot + 1) % 4 } : i)) }));
}

export function putAway(uid: string): void {
  change((t) => {
    const thing = t.items.find((i) => i.uid === uid);
    if (!thing) return t;
    return { ...t, items: t.items.filter((i) => i.uid !== uid), toybox: [...t.toybox, { uid, id: thing.id }] };
  });
}

export function foundSecret(id: string): void {
  change((t) => (t.secrets.includes(id) ? t : { ...t, secrets: [...t.secrets, id] }));
}
