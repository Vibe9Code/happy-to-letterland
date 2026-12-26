import type { Box, V } from './kit';

const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
const sub = (a: V, b: V) => add(a, mul(b, -1));
const cross = ([a, b, c]: V, [x, y, z]: V): V => [b * z - c * y, c * x - a * z, a * y - b * x];
const unit = (a: V) => mul(a, 1 / (Math.hypot(...a) || 1));
const axis = (i: number, s: number): V => [i === 0 ? s : 0, i === 1 ? s : 0, i === 2 ? s : 0];
const signs = [-1, 1];
type Vertex = { p: V; n: V };
type Emit = (a: Vertex, b: Vertex, c: Vertex, d?: Vertex) => void;

// The six inset faces share their perimeter with twelve bevels and eight corner triangles.
function cushion([w, h, d]: V, r: number, emit: Emit) {
  const half = [w / 2, h / 2, d / 2];
  const point = (s: V, i: number): Vertex => {
    const n = axis(i, s[i]);
    return { p: s.map((a, j) => a * (half[j] - r) + r * n[j]) as V, n };
  };
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3,
      k = (i + 2) % 3;
    for (const a of signs) {
      const v = (b: number, c: number, f = i) => point(add(axis(i, a), add(axis(j, b), axis(k, c))), f);
      emit(v(-1, -1), v(1, -1), v(1, 1), v(-1, 1));
      if (r) for (const b of signs) emit(v(b, -1), v(b, 1), v(b, 1, j), v(b, -1, j));
    }
  }
  if (r)
    for (const x of signs)
      for (const y of signs)
        for (const z of signs) {
          const s: V = [x, y, z];
          emit(point(s, 0), point(s, 1), point(s, 2));
        }
}

/** A box with round edges: each face carries its half of the bend, so the light runs over it smoothly. */
function cushionRound(size: V, r: number, emit: Emit) {
  const point = (i: number, a: number, u: number, v: number): Vertex => {
    // Steps 0 and 3 lie halfway round the edge, 1 and 2 where the flat part ends.
    const s = [a, u < 2 ? -1 : 1, v < 2 ? -1 : 1];
    const bend = [1, u % 3 ? 0 : 1, v % 3 ? 0 : 1];
    const n: V = [0, 0, 0],
      core: V = [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      const j = (i + k) % 3;
      n[j] = s[k] * bend[k];
      core[j] = s[k] * (size[j] / 2 - r);
    }
    const dir = unit(n);
    return { p: add(core, mul(dir, r)), n: dir };
  };
  for (let i = 0; i < 3; i++)
    for (const a of signs)
      for (let u = 0; u < 3; u++)
        for (let v = 0; v < 3; v++) emit(point(i, a, u, v), point(i, a, u + 1, v), point(i, a, u + 1, v + 1), point(i, a, u, v + 1));
}

function sweep(rows: Vertex[][], emit: Emit) {
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1],
      b = rows[i];
    for (let j = 0; j < a.length; j++) {
      const k = (j + 1) % a.length;
      emit(a[j], a[k], b[k], b[j]);
    }
  }
}
function cap(row: Vertex[], p: V, n: V, emit: Emit) {
  row.forEach((v, i) => emit({ p, n }, { p: v.p, n }, { p: row[(i + 1) % row.length].p, n }));
}

/** Local surfaces. End caps have separate normals so rims stay crisp. */
function surface(b: Box, emit: Emit) {
  const [, , , w, h, d, , , , shape] = b;
  if (!shape || typeof shape === 'number') {
    cushion([w, h, d], Math.min(w, h, d, typeof shape === 'number' ? 2 * shape : 0.42, Math.min(w, h, d) * 0.76) * 0.5, emit);
    return;
  }
  if (shape.type === 'plush') {
    cushionRound([w, h, d], Math.min(shape.r, w * 0.48, h * 0.48, d * 0.48), emit);
    return;
  }
  const count = shape.steps;
  const ring = (fn: (a: number) => Vertex) => Array.from({ length: count }, (_, i) => fn((i * 2 * Math.PI) / count));
  if (shape.type === 'ball') {
    const l = count / 2;
    sweep(
      Array.from({ length: l + 1 }, (_, i) => {
        const t = Math.PI * (i / l - 0.5);
        return ring((a) => {
          const x = Math.cos(a) * Math.cos(t),
            y = Math.sin(t),
            z = Math.sin(a) * Math.cos(t);
          return { p: [(x * w) / 2, (y * h) / 2, (z * d) / 2], n: unit([x / w, y / h, z / d]) };
        });
      }),
      emit,
    );
    return;
  }
  if (shape.type === 'tube') {
    let u: V = [0, 0, 1];
    const path = shape.points;
    const rows = path.map((p, i) => {
      const t = unit(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]));
      if (Math.hypot(...cross(t, u)) < 0.001) u = Math.abs(t[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0];
      const v = unit(cross(t, u));
      u = cross(v, t);
      return ring((a) => {
        const n = add(mul(u, Math.cos(a)), mul(v, Math.sin(a)));
        return { p: add(p, mul(n, w / 2)), n };
      });
    });
    sweep(rows, emit);
    for (const i of [0, path.length - 1]) cap(rows[i], path[i], unit(sub(path[i], path[i ? i - 1 : 1])), emit);
    return;
  }
  if (shape.type === 'panel') {
    const rows = signs.map((s) => shape.points.map(([x, y]) => ({ p: [x, y, (s * d) / 2] as V, n: axis(2, s) })));
    rows.forEach((row, i) => cap(row, [0, 0, (signs[i] * d) / 2], axis(2, signs[i]), emit));
    rows[0].forEach(({ p }, i) => {
      const j = (i + 1) % rows[0].length,
        q = rows[0][j].p,
        n = unit([q[1] - p[1], p[0] - q[0], 0]);
      emit({ p, n }, { p: q, n }, { p: rows[1][j].p, n }, { p: rows[1][i].p, n });
    });
    return;
  }
  const rows = [1, shape.top].map((k, i) =>
    ring((a) => {
      const x = Math.cos(a),
        z = Math.sin(a);
      return { p: [(x * w * k) / 2, (signs[i] * h) / 2, (z * w * k) / 2], n: unit([x, ((1 - shape.top) * w) / (2 * h), z]) };
    }),
  );
  sweep(rows, emit);
  rows.forEach((row, i) => cap(row, [0, (signs[i] * h) / 2, 0], axis(1, signs[i]), emit));
}

/** Non-indexed, tile tenths, sRGB packed per triangle. All luminous triangles come last. */
export function triangles(boxes: Box[]) {
  const positions: number[] = [],
    normals: number[] = [],
    colors: number[] = [];
  let split = 0;
  for (const glow of [false, true]) {
    if (glow) split = colors.length;
    for (const b of boxes) {
      if (!!b[7] !== glow) continue;
      const center: V = [b[0], b[1] + b[4] / 2, b[2]],
        color = parseInt(b[6].slice(1), 16);
      const angles = b[8] ?? [0, 0, 0],
        [x, y, z] = angles.map(Math.cos),
        [a, c, e] = angles.map(Math.sin);
      const rot = ([i, j, k]: V): V => {
        const f = j * x - k * a,
          g = j * a + k * x,
          l = i * y + g * c;
        return [l * z - f * e, l * e + f * z, g * y - i * c];
      };
      const tri = (i: Vertex, j: Vertex, k: Vertex) => {
        const [u, v, w] = cross(sub(j.p, i.p), sub(k.p, i.p));
        if (u * u + v * v + w * w < 1e-16) return;
        const n = add(i.n, add(j.n, k.n));
        if (u * n[0] + v * n[1] + w * n[2] < 0) [j, k] = [k, j];
        for (const t of [i, j, k]) {
          positions.push(...add(center, rot(t.p)));
          normals.push(...rot(t.n));
        }
        colors.push(color);
      };
      surface(b, (i, j, k, l) => {
        tri(i, j, k);
        if (l) tri(i, k, l);
      });
    }
  }
  return { positions, normals, colors, split };
}
