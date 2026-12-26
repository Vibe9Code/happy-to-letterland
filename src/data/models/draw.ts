import { triangles } from './mesh';
import type { Box } from './kit';

/**
 * Draws a cube model as a flat picture, with no WebGL. The pictures in Word Town come from here,
 * so what she sees before she spells is always the thing that lands in her town.
 */

/** Seen a little from the right and from above, like the town itself */
const TURN = -0.35;
const TILT = 0.39;
const MARGIN = 0.05;

/** RGBA pixels, `size` × `size`, see-through around the model. */
export function drawModel(boxes: Box[], yaw: number, size: number): Uint8ClampedArray<ArrayBuffer> {
  const S = size * 2; // drawn twice as big, then averaged for smooth edges
  const ca = Math.cos(yaw + TURN);
  const sa = Math.sin(yaw + TURN);
  const ct = Math.cos(TILT);
  const st = Math.sin(TILT);
  /** World point → [right, up, towards us] */
  const see = (x: number, y: number, z: number): [number, number, number] => {
    const rx = x * ca + z * sa;
    const rz = z * ca - x * sa;
    return [rx, y * ct - rz * st, rz * ct + y * st];
  };

  const { positions: p, normals, colors } = triangles(boxes);
  let left = Infinity,
    right = -Infinity,
    low = Infinity,
    high = -Infinity;
  const light = new Float32Array(p.length / 3);
  for (let i = 0; i < p.length; i += 3) {
    const [x, y, z] = see(p[i], p[i + 1], p[i + 2]);
    p[i] = x;
    p[i + 1] = y;
    p[i + 2] = z;
    left = Math.min(left, x);
    right = Math.max(right, x);
    low = Math.min(low, y);
    high = Math.max(high, y);
    const [a, b, c] = see(normals[i], normals[i + 1], normals[i + 2]);
    light[i / 3] = 0.9 + 0.25 * Math.max(-0.7, -a * 0.5 + b * 0.68 + c * 0.55);
  }
  const scale = (S * (1 - 2 * MARGIN)) / Math.max(right - left, high - low);
  const offX = S / 2 - ((left + right) / 2) * scale;
  const offY = S / 2 + ((low + high) / 2) * scale;
  const depth = new Float32Array(S * S).fill(-Infinity);
  const big = new Uint8ClampedArray(S * S * 4);

  for (let t = 0; t < colors.length; t++) {
    const k = t * 9,
      ox = offX + p[k] * scale,
      oy = offY - p[k + 1] * scale;
    const ux = (p[k + 3] - p[k]) * scale,
      uy = (p[k + 1] - p[k + 4]) * scale,
      vx = (p[k + 6] - p[k]) * scale,
      vy = (p[k + 1] - p[k + 7]) * scale;
    const det = ux * vy - uy * vx;
    if (det >= -1e-7) continue;
    const x1 = Math.floor(ox + Math.min(0, ux, vx)),
      x2 = Math.ceil(ox + Math.max(0, ux, vx));
    const y1 = Math.floor(oy + Math.min(0, uy, vy)),
      y2 = Math.ceil(oy + Math.max(0, uy, vy));
    const color = colors[t],
      r = color >> 16,
      g = (color >> 8) & 255,
      b = color & 255;
    for (let py = y1; py <= y2; py++) {
      for (let px = x1; px <= x2; px++) {
        const dx = px + 0.5 - ox;
        const dy = py + 0.5 - oy;
        const i = (dx * vy - dy * vx) / det;
        const j = (dy * ux - dx * uy) / det;
        if (i < -1e-7 || j < -1e-7 || i + j > 1.0000001) continue;
        const at = py * S + px;
        const near = p[k + 2] + (p[k + 5] - p[k + 2]) * i + (p[k + 8] - p[k + 2]) * j;
        if (near <= depth[at]) continue;
        depth[at] = near;

        const l = light[t * 3] * (1 - i - j) + light[t * 3 + 1] * i + light[t * 3 + 2] * j;
        big[at * 4] = r * l;
        big[at * 4 + 1] = g * l;
        big[at * 4 + 2] = b * l + Math.max(0, 1 - l) * 26;
        big[at * 4 + 3] = 255;
      }
    }
  }

  const out = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let [r, g, b, a] = [0, 0, 0, 0];
      for (const p of [(y * 2 * S + x * 2) * 4, (y * 2 * S + x * 2 + 1) * 4, ((y * 2 + 1) * S + x * 2) * 4, ((y * 2 + 1) * S + x * 2 + 1) * 4]) {
        if (!big[p + 3]) continue;
        r += big[p];
        g += big[p + 1];
        b += big[p + 2];
        a++;
      }
      if (a) {
        const k = (y * size + x) * 4;
        out[k] = r / a;
        out[k + 1] = g / a;
        out[k + 2] = b / a;
        out[k + 3] = a * 63.75;
      }
    }
  }
  return out;
}
