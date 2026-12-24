/**
 * Pictures for the building blocks, drawn on a canvas (no image files). One face is SIZE×SIZE.
 * Used for the 3D blocks and for the block picker.
 */
export const FACE = 64;
type Ctx = CanvasRenderingContext2D;

const rect = (c: Ctx, color: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
};
const fill = (c: Ctx, color: string) => rect(c, color, 0, 0, FACE, FACE);
const dot = (c: Ctx, color: string, x: number, y: number, r: number) => {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
};
const line = (c: Ctx, color: string, width: number, ...pts: [number, number][]) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
};
/** Darker rim, so single blocks can be told apart */
const rim = (c: Ctx, color = 'rgba(40, 30, 60, 0.2)') => {
  c.strokeStyle = color;
  c.lineWidth = 3;
  c.strokeRect(1.5, 1.5, FACE - 3, FACE - 3);
};
const waves = (c: Ctx) => {
  for (const [x, y] of [[8, 16], [34, 28], [12, 44], [40, 54]] as const) line(c, 'rgba(255, 255, 255, 0.85)', 4, [x, y], [x + 6, y - 4], [x + 12, y]);
};
const RAINBOW = ['#f2545b', '#ff9f43', '#ffd23f', '#4fc264', '#4aa8f0', '#9b7bf0'];

const PAINT: Record<string, (c: Ctx, top: boolean) => void> = {
  a: (c, top) => {
    fill(c, top ? '#6fd06a' : '#a9713f');
    if (top) {
      for (const [x, y] of [[12, 14], [40, 10], [26, 32], [52, 38], [10, 48], [36, 54]]) line(c, '#48ab4c', 4, [x, y], [x + 4, y - 6]);
    } else {
      rect(c, '#6fd06a', 0, 0, FACE, 18);
      for (const x of [0, 16, 32, 48]) rect(c, '#6fd06a', x + 2, 16, 8, 8);
      for (const [x, y] of [[14, 38], [42, 34], [28, 52], [54, 50]]) rect(c, '#8a5a30', x, y, 7, 5);
    }
  },
  b: (c) => {
    fill(c, '#d9a263');
    for (const y of [15, 31, 47]) rect(c, '#b57c42', 0, y, FACE, 3);
    for (const [x, y] of [[20, 0], [44, 18], [14, 34], [50, 50]]) rect(c, '#b57c42', x, y, 3, 14);
  },
  c: (c) => {
    fill(c, '#ffd9c7');
    for (let row = 0; row < 4; row++) for (let i = -1; i < 3; i++) rect(c, (row + i) % 2 ? '#e0605a' : '#ea726a', i * 32 + (row % 2 ? 16 : 0) + 2, row * 16 + 2, 28, 12);
  },
  d: (c) => {
    fill(c, '#a9b3c1');
    for (const [x, y, w, h] of [[4, 6, 24, 16], [34, 4, 26, 22], [6, 28, 30, 14], [42, 32, 18, 24], [8, 48, 26, 12]] as const) rect(c, '#bcc5d1', x, y, w, h);
  },
  e: (c) => {
    fill(c, 'rgba(66, 160, 240, 0.72)');
    waves(c);
  },
  f: (c) => {
    fill(c, '#ffffff');
    rect(c, '#eef2f8', 0, 46, FACE, 18);
  },
  g: (c) => {
    fill(c, 'rgba(190, 236, 255, 0.72)');
    line(c, 'rgba(255, 255, 255, 0.95)', 6, [12, 34], [34, 12]);
    line(c, 'rgba(255, 255, 255, 0.95)', 4, [30, 52], [52, 30]);
  },
  h: (c, top) => {
    RAINBOW.forEach((color, i) => rect(c, color, 0, (i * FACE) / 6, FACE, FACE / 6 + 1));
    if (top) dot(c, 'rgba(255, 255, 255, 0.6)', 32, 32, 12);
  },
  i: (c) => {
    fill(c, '#3aa657');
    for (const [x, y] of [[14, 14], [40, 10], [54, 30], [26, 32], [10, 48], [42, 52]]) dot(c, '#5fc873', x, y, 9);
    for (const [x, y] of [[30, 14], [50, 48], [14, 32]]) dot(c, '#ffb3d9', x, y, 4);
  },
  j: (c, top) => {
    fill(c, '#a9713f');
    if (top) return;
    rect(c, '#2f6b57', 6, 6, 52, 52);
    c.strokeStyle = '#ffffff';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(32, 32, 15, 0, Math.PI * 2);
    c.moveTo(40, 36);
    c.arc(32, 35, 8, 0.15, Math.PI - 0.15);
    c.stroke();
    dot(c, '#ffffff', 27, 27, 2.5);
    dot(c, '#ffffff', 37, 27, 2.5);
  },
  k: (c) => {
    fill(c, '#8fa3bd');
    rect(c, '#b4c4d8', 8, 8, 48, 48);
    line(c, '#dce6f1', 5, [18, 40], [40, 18]);
    for (const [x, y] of [[8, 8], [56, 8], [8, 56], [56, 56]]) dot(c, '#5e7492', x, y, 4);
  },
  l: (c) => {
    fill(c, '#e08e10');
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 4; i++) {
        const [x, y] = [i * 22 + (row % 2 ? 11 : 0) - 1, row * 19 + 4];
        c.fillStyle = '#ffc933';
        c.beginPath();
        for (let k = 0; k < 6; k++) c.lineTo(x + 10 * Math.sin((k * Math.PI) / 3), y + 10 * Math.cos((k * Math.PI) / 3));
        c.fill();
      }
    }
  },
  m: (c) => {
    fill(c, '#ffe3ee');
    for (const [x, y] of [[12, 12], [34, 10], [54, 16], [20, 30], [44, 32], [10, 48], [32, 52], [54, 50]]) {
      dot(c, '#ffd0e2', x, y + 2, 10);
      dot(c, '#fff5f9', x, y - 1, 8);
    }
  },
  n: (c) => {
    fill(c, '#c9443f');
    for (let row = 0; row < 4; row++) for (let i = 0; i < 5; i++) dot(c, row % 2 ? '#ef6a5e' : '#e55a50', i * 16 + (row % 2 ? 8 : 0), row * 16 + 3, 8.5);
  },
  o: (c) => {
    fill(c, '#fff0a0');
    dot(c, '#ffffff', 32, 32, 15);
    c.strokeStyle = '#8a6a2a';
    c.lineWidth = 7;
    c.strokeRect(3, 3, 58, 58);
  },
  p: (c) => {
    fill(c, 'rgba(205, 240, 255, 0.3)');
    line(c, 'rgba(255, 255, 255, 0.9)', 6, [16, 34], [34, 16]);
    c.strokeStyle = '#ffffff';
    c.lineWidth = 9;
    c.strokeRect(4, 4, 56, 56);
  },
  q: (c, top) => {
    fill(c, '#8a4f2a');
    if (top) return;
    rect(c, '#c97b45', 8, 4, 48, 60);
    rect(c, '#bfe9ff', 18, 12, 28, 20);
    rect(c, '#8a4f2a', 30, 12, 4, 20);
    dot(c, '#ffd23f', 47, 44, 4.5);
  },
  r: (c) => {
    fill(c, '#ffffff');
    c.save();
    c.translate(32, 32);
    c.rotate(Math.PI / 4);
    for (let i = -3; i < 4; i++) rect(c, '#ff7fb6', i * 20 - 5, -60, 10, 120);
    c.restore();
  },
};

/** Draw one face at the canvas origin. */
export function paintFace(c: Ctx, ch: string, top: boolean): void {
  c.clearRect(0, 0, FACE, FACE);
  c.save();
  c.beginPath();
  c.rect(0, 0, FACE, FACE);
  c.clip();
  PAINT[ch]?.(c, top);
  rim(c);
  c.restore();
}

const icons = new Map<string, string>();

/** A little cube picture of a block, for buttons. */
export function blockIcon(ch: string): string {
  let url = icons.get(ch);
  if (url) return url;
  const face = document.createElement('canvas');
  face.width = face.height = FACE;
  const fc = face.getContext('2d')!;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const c = canvas.getContext('2d')!;
  const side = (top: boolean, shade: number, m: [number, number, number, number, number, number]) => {
    paintFace(fc, ch, top);
    c.setTransform(...m);
    c.drawImage(face, 0, 0);
    if (shade) rect(c, `rgba(20, 20, 60, ${shade})`, 0, 0, FACE, FACE);
  };
  const u = 42 / FACE;
  side(true, 0, [u, -u / 2, u, u / 2, 6, 27]);
  side(false, 0.06, [u, u / 2, 0, u * 1.07, 6, 27]);
  side(false, 0.2, [u, -u / 2, 0, u * 1.07, 48, 48]);
  url = canvas.toDataURL();
  icons.set(ch, url);
  return url;
}
