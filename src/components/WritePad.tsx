import { useCallback, useEffect, useImperativeHandle, useRef, useState, type PointerEvent, type Ref } from 'react';
import type { InkId } from '../engine/progress';
import type { WordEntry } from '../types';

/**
 * Magic Frosting pad: 4-line school paper (☁️ Sky, dashed 🌱 Grass, bold red Baseline, 🪱 Worm)
 * and finger/stylus ink in fun "frosting" styles.
 * - show="blank": just the lines (write from memory)
 * - show="ghost": the word in light grey to trace over
 * - show="model": the correct word in dark ink (heart letters in gold), read-only, for checking
 * Line positions come from the real font metrics of the word, so the ghost/model letters sit exactly on the lines
 * and a "blank" pad for the same word has identical lines.
 * `wand` (model only) = PLM Gold Wand: heart letters get a gold highlight + underline, and a rainbow
 * Magic-E arch joins the vowel to its silent e.
 * `analyze()` runs simple geometric checks on her strokes (no handwriting recognition):
 *  - Baseline Mole: letters sagging below the red baseline (words without g j p q y)
 *  - Little-Letter Bird: the first letter is too tall (a capital) where it should be small
 *  - Cherry-Dot: an i or j without its dot
 */

export interface WritingReport {
  mole: boolean;
  bird: boolean;
  cherry: boolean;
}

export interface WritePadHandle {
  clear: () => void;
  undo: () => void;
  analyze: () => WritingReport;
}

interface Props {
  entry: WordEntry;
  show: 'blank' | 'ghost' | 'model';
  readOnly?: boolean;
  /** Called when the pad goes from empty to inked or back */
  onInk?: (hasInk: boolean) => void;
  className?: string;
  ink?: InkId;
  wand?: boolean;
  ref?: Ref<WritePadHandle>;
}

type Pt = [number, number];

const FONT = "700 {size}px Andika, Fredoka, system-ui, sans-serif";
const INK = '#1f3fbf';
const MARGIN = 34;
const GHOST = 'rgba(23, 32, 51, 0.16)';
const MODEL = '#172033';
const HEART = '#e07b00';

interface Layout {
  size: number;
  baseline: number;
  xLine: number;
  topLine: number;
  bottomLine: number;
  startX: number;
}

function layoutFor(ctx: CanvasRenderingContext2D, word: string, w: number, h: number): Layout {
  // Ascender + descender should fill ~80% of the height; the word may use ~88% of the width.
  let size = h * 0.72;
  ctx.font = FONT.replace('{size}', String(size));
  const width = ctx.measureText(word).width;
  if (width > w * 0.88) size *= (w * 0.88) / width;
  ctx.font = FONT.replace('{size}', String(size));
  const asc = ctx.measureText('l').actualBoundingBoxAscent || size * 0.72;
  const xh = ctx.measureText('x').actualBoundingBoxAscent || size * 0.48;
  const desc = ctx.measureText('g').actualBoundingBoxDescent || size * 0.22;
  const used = asc + desc;
  const baseline = (h - used) / 2 + asc;
  return {
    size,
    baseline,
    xLine: baseline - xh,
    topLine: baseline - asc,
    bottomLine: baseline + desc,
    startX: (w - ctx.measureText(word).width) / 2,
  };
}

/** Stroke a path in one of the Magic Frosting inks. */
function strokeInk(ctx: CanvasRenderingContext2D, pts: [number, number][], ink: InkId, width: number, strokeIndex: number) {
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    if (pts.length === 1) ctx.lineTo(pts[0][0] + 0.1, pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = width;
  switch (ink) {
    case 'rainbow': {
      if (pts.length < 2) {
        ctx.strokeStyle = `hsl(${(strokeIndex * 60) % 360} 85% 55%)`;
        path();
        ctx.stroke();
        break;
      }
      for (let i = 1; i < pts.length; i++) {
        ctx.strokeStyle = `hsl(${(strokeIndex * 60 + i * 4) % 360} 85% 55%)`;
        ctx.beginPath();
        ctx.moveTo(pts[i - 1][0], pts[i - 1][1]);
        ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.stroke();
      }
      break;
    }
    case 'gold': {
      ctx.shadowColor = 'rgba(255, 196, 0, 0.8)';
      ctx.shadowBlur = width * 0.9;
      ctx.strokeStyle = '#e0a400';
      path();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffe680';
      ctx.lineWidth = width * 0.35;
      path();
      ctx.stroke();
      ctx.fillStyle = '#fff';
      for (let i = 0; i < pts.length; i += 7) {
        ctx.beginPath();
        ctx.arc(pts[i][0] + width * 0.2, pts[i][1] - width * 0.2, width * 0.14, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'bubble': {
      ctx.strokeStyle = '#7cc8ff';
      path();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = Math.max(1.5, width * 0.18);
      for (let i = 0; i < pts.length; i += 5) {
        ctx.beginPath();
        ctx.arc(pts[i][0], pts[i][1], width * 0.32, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
    case 'galaxy': {
      ctx.shadowColor = 'rgba(138, 77, 255, 0.9)';
      ctx.shadowBlur = width * 1.1;
      ctx.strokeStyle = '#3b1f8f';
      path();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff8c4';
      for (let i = 3; i < pts.length; i += 6) {
        ctx.beginPath();
        ctx.arc(pts[i][0], pts[i][1], width * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    default:
      ctx.strokeStyle = INK;
      path();
      ctx.stroke();
  }
  ctx.restore();
}

const ASCENDERS = /[bdfhklt]/;
const DESCENDERS = /[gjpqy]/;

/** Geometric checks on her strokes (pixel coordinates), relative to the writing lines. */
function analyzeStrokes(word: string, strokes: [number, number][][], L: Layout): WritingReport {
  const report: WritingReport = { mole: false, bird: false, cherry: false };
  const all = strokes.flat();
  if (all.length === 0) return report;
  const xh = L.baseline - L.xLine;
  const lower = word.toLowerCase();

  // Baseline Mole: lots of ink well below the baseline in a word with no tails.
  if (!DESCENDERS.test(lower)) {
    const below = all.filter(([, y]) => y > L.baseline + xh * 0.45).length;
    if (below / all.length > 0.12) report.mole = true;
  }

  const boxes = strokes
    .filter((s) => s.length > 0)
    .map((s) => {
      const xs = s.map((p) => p[0]);
      const ys = s.map((p) => p[1]);
      return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
    });

  // Little-Letter Bird: the first letter flies up to the sky line when it should stay small.
  const first = word[0];
  // Only for words that really start small: names and days (August, Thursday) start with a capital on purpose.
  if (first && /^[a-z]$/.test(first) && !ASCENDERS.test(first) && !/[ij]/.test(first) && boxes.length) {
    const sorted = [...boxes].sort((a, b) => a.minX - b.minX);
    const lead = sorted[0];
    const letterW = xh * 1.1;
    const group = sorted.filter((b) => b.minX < lead.minX + letterW * 0.7);
    const top = Math.min(...group.map((b) => b.minY));
    if (top < L.xLine - (L.xLine - L.topLine) * 0.55) report.bird = true;
  }

  // Cherry-Dot: every i / j needs a little dot above the grass line.
  const needDots = (lower.match(/[ij]/g) ?? []).length;
  if (needDots > 0) {
    const dots = boxes.filter((b) => Math.max(b.maxX - b.minX, b.maxY - b.minY) < xh * 0.55 && b.maxY < L.xLine + xh * 0.2).length;
    if (dots < needDots) report.cherry = true;
  }
  return report;
}

export function WritePad({ entry, show, readOnly = false, onInk, className, ref, ink = 'classic', wand = false }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLCanvasElement>(null);
  const inkRef = useRef<HTMLCanvasElement>(null);
  /** Strokes in 0..1 coordinates, so they survive a resize. */
  const strokes = useRef<Pt[][]>([]);
  const drawing = useRef<Pt[] | null>(null);
  const layoutRef = useRef<Layout | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [fontsReady, setFontsReady] = useState(false);
  const onInkRef = useRef(onInk);
  useEffect(() => {
    onInkRef.current = onInk;
  }, [onInk]);

  // Wait for Andika so the ghost letters and lines use the right shapes.
  useEffect(() => {
    let alive = true;
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    if (!fonts) {
      setFontsReady(true);
      return;
    }
    fonts
      .load('700 40px Andika')
      .catch(() => undefined)
      .finally(() => alive && setFontsReady(true));
    return () => {
      alive = false;
    };
  }, []);

  // Track the pad size.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const lineWidth = useCallback(() => Math.max(5, Math.min(12, size.h * 0.045)), [size.h]);

  const redrawInk = useCallback(() => {
    const c = inkRef.current;
    if (!c || !size.w) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size.w, size.h);
    const all = drawing.current ? [...strokes.current, drawing.current] : strokes.current;
    all.forEach((s, i) => {
      if (s.length === 0) return;
      strokeInk(
        ctx,
        s.map(([x, y]) => [x * size.w, y * size.h]),
        ink,
        lineWidth(),
        i,
      );
    });
  }, [size, lineWidth, ink]);

  // Background: lines + ghost/model word.
  useEffect(() => {
    const bg = bgRef.current;
    const ink = inkRef.current;
    if (!bg || !ink || !size.w || !fontsReady) return;
    const dpr = window.devicePixelRatio || 1;
    for (const c of [bg, ink]) {
      c.width = Math.round(size.w * dpr);
      c.height = Math.round(size.h * dpr);
    }
    const ctx = bg.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size.w, size.h);
    const L = layoutFor(ctx, entry.word, size.w - MARGIN, size.h);
    L.startX += MARGIN;
    layoutRef.current = L;

    const line = (y: number, color: string, width: number, dash: number[] = []) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(MARGIN, y);
      ctx.lineTo(size.w - 10, y);
      ctx.stroke();
      ctx.restore();
    };
    // ☁️ Sky · 🌱 Grass (dashed) · Baseline (bold red) · 🪱 Worm
    line(L.topLine, '#8ec5ff', 2);
    line(L.xLine, '#5fc46f', 2, [10, 8]);
    line(L.baseline, '#ff4d4d', 4);
    line(L.bottomLine, '#c08a5a', 2);
    const icon = Math.max(12, Math.min(20, (L.bottomLine - L.topLine) * 0.16));
    ctx.font = `${icon}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('☁️', MARGIN / 2 + 2, L.topLine);
    ctx.fillText('🌱', MARGIN / 2 + 2, L.xLine);
    ctx.fillStyle = '#ff4d4d';
    ctx.beginPath();
    ctx.arc(MARGIN / 2 + 2, L.baseline, icon * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillText('🪱', MARGIN / 2 + 2, L.bottomLine);
    ctx.textAlign = 'start';

    if (show !== 'blank') {
      ctx.font = FONT.replace('{size}', String(L.size));
      ctx.textBaseline = 'alphabetic';
      let x = L.startX;
      const spans: { x0: number; x1: number }[] = [];
      for (const g of entry.graphemes) {
        const w = ctx.measureText(g.g).width;
        spans.push({ x0: x, x1: x + w });
        x += w;
      }
      if (show === 'model' && wand) {
        // PLM Gold Wand: gold highlight behind each heart part + underline
        entry.graphemes.forEach((g, i) => {
          if (!g.heart) return;
          const { x0, x1 } = spans[i];
          ctx.fillStyle = 'rgba(255, 214, 64, 0.45)';
          ctx.fillRect(x0 - 2, L.xLine - 4, x1 - x0 + 4, L.baseline - L.xLine + 8);
          if (g.soundKey === 'silent') return;
          ctx.strokeStyle = '#e0a400';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(x0, L.baseline + 8);
          ctx.lineTo(x1, L.baseline + 8);
          ctx.stroke();
        });
      }
      ctx.font = FONT.replace('{size}', String(L.size));
      entry.graphemes.forEach((g, i) => {
        ctx.fillStyle = show === 'ghost' ? GHOST : g.heart ? HEART : MODEL;
        ctx.fillText(g.g, spans[i].x0, L.baseline);
      });
      if (show === 'model' && wand && entry.splitArch) {
        const [a, b] = entry.splitArch;
        const ax = (spans[a].x0 + spans[a].x1) / 2;
        const bx = (spans[b].x0 + spans[b].x1) / 2;
        const y0 = L.xLine - 4;
        const peak = Math.max(4, L.topLine - (L.xLine - L.topLine) * 0.1);
        const grad = ctx.createLinearGradient(ax, 0, bx, 0);
        ['#ff5f5f', '#ffb13b', '#5fd47a', '#4fa8ff', '#a06bff'].forEach((c, k) => grad.addColorStop(k / 4, c));
        ctx.strokeStyle = grad;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ax, y0);
        ctx.quadraticCurveTo((ax + bx) / 2, peak - (y0 - peak) * 0.6, bx, y0);
        ctx.stroke();
      }
    }
    redrawInk();
  }, [entry, show, size, fontsReady, redrawInk, wand]);

  const clear = useCallback(() => {
    strokes.current = [];
    drawing.current = null;
    redrawInk();
    onInkRef.current?.(false);
  }, [redrawInk]);

  const undo = useCallback(() => {
    strokes.current = strokes.current.slice(0, -1);
    redrawInk();
    onInkRef.current?.(strokes.current.length > 0);
  }, [redrawInk]);

  const analyze = useCallback((): WritingReport => {
    const L = layoutRef.current;
    if (!L || !size.w) return { mole: false, bird: false, cherry: false };
    const px = strokes.current.map((s) => s.map(([x, y]) => [x * size.w, y * size.h] as [number, number]));
    return analyzeStrokes(entry.word, px, L);
  }, [entry.word, size]);

  useImperativeHandle(ref, () => ({ clear, undo, analyze }), [clear, undo, analyze]);

  const point = (e: PointerEvent<HTMLCanvasElement>): Pt => {
    const r = e.currentTarget.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };

  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    if (readOnly) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    drawing.current = [point(e)];
    redrawInk();
  };

  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    if (readOnly || !drawing.current) return;
    e.preventDefault();
    const native = e.nativeEvent as globalThis.PointerEvent;
    const events = typeof native.getCoalescedEvents === 'function' ? native.getCoalescedEvents() : [];
    const r = e.currentTarget.getBoundingClientRect();
    if (events.length > 0) {
      for (const ev of events) drawing.current.push([(ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height]);
    } else drawing.current.push(point(e));
    redrawInk();
  };

  const up = () => {
    if (!drawing.current) return;
    const wasEmpty = strokes.current.length === 0;
    strokes.current = [...strokes.current, drawing.current];
    drawing.current = null;
    redrawInk();
    if (wasEmpty) onInkRef.current?.(true);
  };

  return (
    <div ref={wrapRef} className={`write-pad${readOnly ? ' read-only' : ''}${className ? ` ${className}` : ''}`}>
      <canvas ref={bgRef} className="write-pad-bg" aria-hidden />
      <canvas
        ref={inkRef}
        className="write-pad-ink"
        aria-label={readOnly ? `The word ${entry.word}` : 'Writing area: write with your finger'}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      />
    </div>
  );
}
