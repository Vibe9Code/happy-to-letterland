import { triangles } from '../src/data/models/mesh';
/**
 * Checks the Word Town models.  bun tools/check-models.ts [set1 word word …]
 * With a set: that set, and whether every listed word is in it. Without: everything.
 * bun tools/check-models.ts friends    only the pups, the critters and the town pieces
 */
import { isLetters, lookFor, wordFor } from '../src/data/town';
import { CRITTERS } from '../src/data/critters';
import { FRIENDS, type FriendId } from '../src/data/friends';
import { critterBoxes, pupBoxes } from '../src/data/models/friends';
import type { Model } from '../src/data/models/kit';
import { PIECES } from '../src/data/models/pieces';
import { WORDS_BY_ID } from '../src/data/words';

const [set, ...wanted] = process.argv.slice(2);
const bad: string[] = [];
const seen = new Map<string, string>();
function check(name: string, m: Model) {
  const say = (t: string) => bad.push(`${name}: ${t}`);
  if (!['animal', 'flyer', 'vehicle', 'plant', 'still'].includes(m.kind)) say(`kind "${m.kind}"`);
  if (!m.emoji) say('no emoji');
  if (!m.boxes.length) say('empty');
  if (!Number.isFinite(m.yaw ?? 0)) say('invalid yaw');
  let [x1, x2, z1, z2, y1, y2] = [99, -99, 99, -99, 99, -99];
  for (const b of m.boxes) {
    const [x, y, z, w, h, d, color] = b;
    if (![x, y, z, w, h, d].every(Number.isFinite)) say(`box with a bad number: ${b}`);
    if (!(w > 0 && h > 0 && d > 0)) say(`box without a size: ${b}`);
    if (!/^#[0-9a-f]{6}$/i.test(color)) say(`colour ${color}`);
  }
  const { positions, colors, normals } = triangles(m.boxes);
  if (!positions.every(Number.isFinite) || !normals.every(Number.isFinite) || !colors.length) say('invalid geometry');
  if (colors.length > 6000) say('over 6000 triangles');
  if (set) console.log(name, colors.length);
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i],
      y = positions[i + 1],
      z = positions[i + 2];
    x1 = Math.min(x1, x);
    x2 = Math.max(x2, x);
    y1 = Math.min(y1, y);
    y2 = Math.max(y2, y);
    z1 = Math.min(z1, z);
    z2 = Math.max(z2, z);
  }
  if (set && !name.startsWith('piece:') && y2 < 4.99) say('height below 5');
  if (x1 < -5.01 || x2 > 5.01 || z1 < -5.01 || z2 > 5.01)
    say(`outside its tile: x ${x1.toFixed(1)}..${x2.toFixed(1)}, z ${z1.toFixed(1)}..${z2.toFixed(1)}`);
  if (Math.abs(y1) > 0.01) say(`lowest point is ${y1.toFixed(2)}, must be 0`);
  if (y2 > 14) say(`${y2.toFixed(1)} high, at most 14`);
  if (Math.max(x2 - x1, z2 - z1, y2) < 5) say('too small');
  const shape = JSON.stringify(m.boxes);
  if (seen.has(shape)) say(`exactly the same as ${seen.get(shape)}`);
  seen.set(shape, name);
}
function friends() {
  for (const id of Object.keys(FRIENDS)) check('pup:' + id, { kind: 'animal', emoji: '🐶', boxes: pupBoxes(id as FriendId) });
  for (const c of CRITTERS) check('critter:' + c.id, { kind: c.kind, emoji: '🐾', boxes: critterBoxes(c.id) });
  for (const [name, m] of Object.entries(PIECES)) check('piece:' + name, m);
}
if (set === 'friends') friends();
else if (set) {
  const models = Object.values(await import(`../src/data/models/${set}`))[0] as Record<string, Model>;
  for (const [name, m] of Object.entries(models)) {
    if (!Object.values(WORDS_BY_ID).some((e) => e.word.toLowerCase() === name)) bad.push(`${name}: not a word in the word bank`);
    check(name, m);
  }
  for (const w of wanted) if (!models[w]) bad.push(`${w}: missing`);
  console.log(`${set}: ${Object.keys(models).length} models`);
} else {
  const ids = Object.keys(WORDS_BY_ID);
  for (const id of ids) check(id, lookFor(id).model);
  friends();
  const letters = ids.filter(isLetters);
  console.log(`${ids.length} words, ${letters.length} in cube letters: ${letters.map(wordFor).join(' ')}`);
}
console.log(bad.length ? bad.join('\n') : 'All good');
process.exit(bad.length ? 1 : 0);
