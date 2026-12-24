import { CRITTER_BY_ID } from '../data/critters';

const pictures = new Map<string, string>();

/** A flat picture of a critter, drawn from its cube model. `dark` = only its shape (not met yet). */
export function critterPicture(id: string, dark = false): string {
  const key = `${id}${dark ? ':dark' : ''}`;
  let url = pictures.get(key);
  if (url) return url;
  const { boxes } = CRITTER_BY_ID[id];
  const SIZE = 220;
  const LEAN = 0.35; // how much of the tops is seen
  const faces = boxes
    .map(([x, y, z, w, h, d, color]) => ({ x: x - w / 2, w, h, d, color, z: z + d / 2, y: y + h }))
    .sort((a, b) => a.z - b.z || a.y - b.y);
  const left = Math.min(...faces.map((f) => f.x));
  const right = Math.max(...faces.map((f) => f.x + f.w));
  const top = Math.min(...faces.map((f) => (f.z - f.d) * LEAN - f.y));
  const bottom = Math.max(...faces.map((f) => f.z * LEAN - f.y + f.h));
  const u = (SIZE - 16) / Math.max(right - left, bottom - top);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const c = canvas.getContext('2d')!;
  c.translate(SIZE / 2 - ((left + right) / 2) * u, SIZE / 2 - ((top + bottom) / 2) * u);
  for (const f of faces) {
    const y = f.z * LEAN - f.y;
    c.fillStyle = dark ? '#3a4560' : f.color;
    c.fillRect(f.x * u, y * u, f.w * u + 0.5, f.h * u + 0.5);
    c.fillRect(f.x * u, (y - f.d * LEAN) * u, f.w * u + 0.5, f.d * LEAN * u + 0.5);
    if (dark) continue;
    c.fillStyle = 'rgba(255, 255, 255, 0.28)';
    c.fillRect(f.x * u, (y - f.d * LEAN) * u, f.w * u + 0.5, f.d * LEAN * u);
  }
  url = canvas.toDataURL();
  pictures.set(key, url);
  return url;
}
