import { BLUE, box, GOLD, GREEN, INK, ORANGE, PINK, PURPLE, YELLOW, type Box } from './kit';

/**
 * Words with no picture (was, their, because…) become the word itself, in cube letters.
 * The tricky heart letters are gold. While she still has to remember a word, its letters hide in a present.
 */

/** Small letters on 9 rows: 2 up, 5 for the body, 2 down. */
const FONT: Record<string, string> = {
  a: '.../.../.##./...#/.###/#..#/.###/.../...',
  b: '#.../#.../###./#..#/#..#/#..#/###.',
  c: '.../.../.##/#../#../#../.##',
  d: '...#/...#/.###/#..#/#..#/#..#/.###',
  e: '..../..../.##./#..#/####/#.../.###',
  f: '.##/#../###/#../#../#../#..',
  g: '..../..../.###/#..#/#..#/#..#/.###/...#/.##.',
  h: '#.../#.../###./#..#/#..#/#..#/#..#',
  i: '#/./#/#/#/#/#',
  j: '.#/../.#/.#/.#/.#/.#/.#/#.',
  k: '#.../#.../#..#/#.#./##../#.#./#..#',
  l: '#./#./#./#./#./#./.#',
  m: '...../...../####./#.#.#/#.#.#/#.#.#/#.#.#',
  n: '..../..../###./#..#/#..#/#..#/#..#',
  o: '..../..../.##./#..#/#..#/#..#/.##.',
  p: '..../..../###./#..#/#..#/#..#/###./#.../#...',
  q: '..../..../.###/#..#/#..#/#..#/.###/...#/...#',
  r: '.../.../#.#/##./#../#../#..',
  s: '..../..../.###/#.../.##./...#/###.',
  t: '.#./.#./###/.#./.#./.#./..#',
  u: '..../..../#..#/#..#/#..#/#..#/.###',
  v: '...../...../#...#/#...#/#...#/.#.#./..#..',
  w: '...../...../#...#/#.#.#/#.#.#/#.#.#/.#.#.',
  x: '..../..../#..#/#..#/.##./#..#/#..#',
  y: '..../..../#..#/#..#/#..#/#..#/.###/...#/.##.',
  z: '..../..../####/...#/.##./#.../####',
};
const COLOURS = [BLUE, PINK, GREEN, PURPLE, ORANGE];

/** Runs of cubes for one letter: [column, row from the top, width, height] */
export function strokes(ch: string): { cells: [number, number, number, number][]; width: number } {
  const rows = (FONT[ch] ?? FONT.x).split('/');
  const width = Math.max(...rows.map((r) => r.length));
  const open = rows.map((r) => [...r.padEnd(width, '.')].map((c) => c === '#'));
  const cells: [number, number, number, number][] = [];
  for (let y = 0; y < open.length; y++) {
    for (let x = 0; x < width; x++) {
      if (!open[y][x]) continue;
      let w = 1;
      while (x + w < width && open[y][x + w]) w++;
      let h = 1;
      if (w === 1) while (open[y + h]?.[x] && !open[y + h][x - 1] && !open[y + h][x + 1]) h++;
      for (let j = 0; j < h; j++) open[y + j].fill(false, x, x + w);
      cells.push([x, y, w, h]);
    }
  }
  return { cells, width };
}

/** `parts` are the teaching chunks of the word; the ones in `hearts` are gold. Long words stand in two rows. */
export function letterBoxes(parts: string[], hearts: number[]): Box[] {
  const all = parts.flatMap((p, i) => [...p.toLowerCase()].map((ch) => ({ ch, heart: hearts.includes(i), part: i })));
  let cut = all.length;
  if (all.length > 5) {
    const half = all.length / 2;
    for (let i = 1; i < all.length; i++) if (all[i].part !== all[i - 1].part && Math.abs(i - half) < Math.abs(cut - half)) cut = i;
    if (cut === all.length) cut = Math.ceil(half);
  }
  const rows = [all.slice(0, cut), all.slice(cut)].filter((r) => r.length);
  const wide = rows.map((r) => r.reduce((n, l) => n + strokes(l.ch).width + 1, -1));
  const u = Math.min(0.72, 9 / Math.max(...wide));
  const out: Box[] = [];
  rows.forEach((row, ri) => {
    const front = ri === rows.length - 1;
    const z = rows.length === 1 ? 0 : front ? 1.8 : -1.8;
    const floor = front ? 0.8 : 0.8 + 6.5 * u;
    const deep = row.some((l) => 'gjpqy'.includes(l.ch)) ? 2 : 0;
    out.push(box(0, 0, z, wide[ri] * u + 1.2, floor, 3, front ? '#fff7e0' : '#ffe9b8'));
    let x = (-wide[ri] * u) / 2;
    row.forEach((l, i) => {
      const { cells, width } = strokes(l.ch);
      const color = l.heart ? GOLD : COLOURS[(i + ri * 2) % COLOURS.length];
      for (const [cx, cy, w, h] of cells) out.push(box(x + (cx + w / 2) * u, floor + (7 + deep - cy - h) * u, z, w * u, h * u, 0.8, color));
      x += (width + 1) * u;
    });
  });
  return out;
}

/** A closed present: something without a picture waits inside. */
export const MYSTERY: Box[] = [
  box(0, 0, 0, 7, 5.4, 7, PURPLE),
  box(0, 5.4, 0, 7.8, 1.6, 7.8, '#b79cff'),
  box(0, 0, 0, 1.6, 5.5, 7.3, YELLOW),
  box(0, 0, 0, 7.3, 5.5, 1.6, YELLOW),
  box(0, 5.4, 0, 1.6, 1.8, 8.1, YELLOW),
  box(0, 5.4, 0, 8.1, 1.8, 1.6, YELLOW),
  box(-1.5, 7.2, 0, 2.4, 1.8, 1.4, YELLOW),
  box(1.5, 7.2, 0, 2.4, 1.8, 1.4, YELLOW),
  box(0, 7.2, 0, 1.2, 1.2, 1.6, GOLD),
  box(-1.75, 3.9, 3.7, 0.9, 0.9, 0.3, INK),
  box(1.75, 3.9, 3.7, 0.9, 0.9, 0.3, INK),
];
