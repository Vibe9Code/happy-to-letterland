import type { Box } from './kit';

/**
 * Draws a cube model as a flat picture, with no WebGL. The pictures in Word Town come from here,
 * so what she sees before she spells is always the thing that lands in her town.
 */

/** Seen a little from the right and from above, like the town itself */
const TURN = -0.35;
const TILT = 0.55;
const MARGIN = 0.05;

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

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

  type V = [number, number, number];
  const faces: { o: V; u: V; v: V; color: [number, number, number] }[] = [];
  let [left, right, low, high] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const [x, y, z, w, h, d, color] of boxes) {
    const base = rgb(color);
    const add = (shade: number, o: V, u: V, v: V) => {
      const a = see(...o);
      const to = (p: V): V => {
        const q = see(o[0] + p[0], o[1] + p[1], o[2] + p[2]);
        return [q[0] - a[0], q[1] - a[1], q[2] - a[2]];
      };
      const f = { o: a, u: to(u), v: to(v), color: base.map((c) => Math.min(255, c * shade)) as V };
      faces.push(f);
      for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const px = f.o[0] + f.u[0] * i + f.v[0] * j;
        const py = f.o[1] + f.u[1] * i + f.v[1] * j;
        left = Math.min(left, px);
        right = Math.max(right, px);
        low = Math.min(low, py);
        high = Math.max(high, py);
      }
    };
    const [x0, z0] = [x - w / 2, z - d / 2];
    add(1.06, [x0, y + h, z0], [w, 0, 0], [0, 0, d]);
    // Only the sides that face us
    if (ca >= 0) add(0.75 + 0.2 * ca, [x0, y, z0 + d], [w, 0, 0], [0, h, 0]);
    else add(0.75 - 0.2 * ca, [x0, y, z0], [w, 0, 0], [0, h, 0]);
    if (-sa >= 0) add(0.75 - 0.2 * sa, [x0 + w, y, z0], [0, 0, d], [0, h, 0]);
    else add(0.75 + 0.2 * sa, [x0, y, z0], [0, 0, d], [0, h, 0]);
  }

  const scale = (S * (1 - 2 * MARGIN)) / Math.max(right - left, high - low);
  const offX = S / 2 - ((left + right) / 2) * scale;
  const offY = S / 2 + ((low + high) / 2) * scale;
  const depth = new Float32Array(S * S).fill(-Infinity);
  const big = new Uint8Array(S * S * 4);
  for (const { o, u, v, color } of faces) {
    const [ox, oy] = [offX + o[0] * scale, offY - o[1] * scale];
    const [ux, uy, vx, vy] = [u[0] * scale, -u[1] * scale, v[0] * scale, -v[1] * scale];
    const det = ux * vy - uy * vx;
    if (Math.abs(det) < 1e-6) continue;
    const xs = [ox, ox + ux, ox + vx, ox + ux + vx];
    const ys = [oy, oy + uy, oy + vy, oy + uy + vy];
    const [x1, x2] = [Math.max(0, Math.floor(Math.min(...xs))), Math.min(S - 1, Math.ceil(Math.max(...xs)))];
    const [y1, y2] = [Math.max(0, Math.floor(Math.min(...ys))), Math.min(S - 1, Math.ceil(Math.max(...ys)))];
    for (let py = y1; py <= y2; py++) {
      for (let px = x1; px <= x2; px++) {
        const dx = px + 0.5 - ox;
        const dy = py + 0.5 - oy;
        const i = (dx * vy - dy * vx) / det;
        const j = (dy * ux - dx * uy) / det;
        if (i < 0 || i > 1 || j < 0 || j > 1) continue;
        const at = py * S + px;
        const near = o[2] + u[2] * i + v[2] * j;
        if (near <= depth[at]) continue;
        depth[at] = near;
        big[at * 4] = color[0];
        big[at * 4 + 1] = color[1];
        big[at * 4 + 2] = color[2];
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
      if (a) out.set([r / a, g / a, b / a, a * 63.75], (y * size + x) * 4);
    }
  }
  return out;
}
