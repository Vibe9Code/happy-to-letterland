/**
 * Draws Word Town models on one big picture, with their names, to look them over.
 *   bun tools/model-sheet.ts out.png coin head child     these words
 *   bun tools/model-sheet.ts out.png set1                every model of a set
 *   bun tools/model-sheet.ts out.png set1 24 48          only models 24 to 47 of a set
 *   bun tools/model-sheet.ts out.png critters            the critters; also: pups, pieces
 *   bun tools/model-sheet.ts out.png critter:dew pup:pip piece:road cow   any mix, side by side
 *   bun tools/model-sheet.ts out.png pup:pip pup:pip@1.6 pup:pip@3.1   the same, turned: side and back
 */
import { deflateSync } from 'node:zlib';
import { drawModel } from '../src/data/models/draw';
import { strokes } from '../src/data/models/letters';
import { triangles } from '../src/data/models/mesh';
import { CRITTER_BY_ID } from '../src/data/critters';
import { FRIENDS, type FriendId } from '../src/data/friends';
import { critterBoxes, pupBoxes } from '../src/data/models/friends';
import { PIECES } from '../src/data/models/pieces';
import { lookFor } from '../src/data/town';

const [out, first, ...more] = process.argv.slice(2);
let ids = [first, ...more];
if (/^set\d$/.test(first)) {
  const set = Object.values(await import(`../src/data/models/${first}`))[0] as Record<string, unknown>;
  ids = Object.keys(set).slice(Number(more[0] ?? 0), Number(more[1] ?? 999));
}
if (first === 'critters') ids = Object.keys(CRITTER_BY_ID).map((id) => 'critter:' + id);
if (first === 'pups') ids = Object.keys(FRIENDS).map((id) => 'pup:' + id);
if (first === 'pieces') ids = Object.keys(PIECES).map((id) => 'piece:' + id);
const CELL = 190;
const PIC = 160;
const cols = Math.min(ids.length === 25 ? 5 : 6, ids.length);
const W = cols * CELL;
const H = Math.ceil(ids.length / cols) * (CELL + 14);
const px = new Uint8Array(W * H * 4).fill(255);
const dot = (x: number, y: number, c: number[], a = 1) => {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  for (let k = 0; k < 3; k++) px[i + k] = px[i + k] * (1 - a) + c[k] * a;
};
ids.forEach((name, n) => {
  const [id, turned] = name.split('@');
  const x0 = (n % cols) * CELL;
  const y0 = Math.floor(n / cols) * (CELL + 14);
  for (let y = 0; y < CELL + 10; y++) for (let x = 0; x < CELL - 4; x++) dot(x0 + x, y0 + y, [244, 244, 235]);
  const model =
    id.startsWith('critter:')
      ? { boxes: critterBoxes(id.slice(8)), yaw: 0.26 }
      : id.startsWith('pup:')
        ? { boxes: pupBoxes(id.slice(4) as FriendId), yaw: 0.26 }
        : lookFor(id).model;
  console.log(id, triangles(model.boxes).colors.length);
  const pic = drawModel(model.boxes, turned ? Number(turned) : (model.yaw ?? 0), PIC);
  for (let y = 0; y < PIC; y++)
    for (let x = 0; x < PIC; x++)
      dot(x0 + x + 13, y0 + y + 6, [...pic.slice((y * PIC + x) * 4, (y * PIC + x) * 4 + 3)], pic[(y * PIC + x) * 4 + 3] / 255);
  let tx = x0 + 8;
  for (const ch of id.toLowerCase().replace(/[^a-z]/g, '')) {
    const { cells, width } = strokes(ch);
    for (const [cx, cy, w, h] of cells)
      for (let y = 0; y < h * 2; y++) for (let x = 0; x < w * 2; x++) dot(tx + cx * 2 + x, y0 + 176 + cy * 2 + y, [29, 36, 51]);
    tx += (width + 1) * 2;
  }
});

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const chunk = (type: string, data: Uint8Array) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE((body.reduce((c, b) => crcTable[(c ^ b) & 255] ^ (c >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0);
  return Buffer.concat([len, body, crc]);
};
const raw = Buffer.alloc((W * 4 + 1) * H);
for (let y = 0; y < H; y++) raw.set(px.subarray(y * W * 4, (y + 1) * W * 4), y * (W * 4 + 1) + 1);
const head = Buffer.alloc(13);
head.writeUInt32BE(W, 0);
head.writeUInt32BE(H, 4);
head.set([8, 6, 0, 0, 0], 8);
await Bun.write(
  out,
  Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', new Uint8Array()),
  ]),
);
console.log(`${ids.length} models → ${out}`);
