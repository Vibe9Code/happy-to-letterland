import { useCallback, useEffect, useImperativeHandle, useRef, useState, type PointerEvent, type Ref } from 'react';
import type { WordEntry } from '../types';

/**
 * Handwriting pad: school-style writing lines and finger/stylus ink.
 * - show="blank": just the lines (write from memory)
 * - show="ghost": the word in light grey to trace over
 * - show="model": the correct word in dark ink (heart letters in gold), read-only, for checking
 * Line positions come from the real font metrics of the word, so the ghost/model letters sit exactly on the lines
 * and a "blank" pad for the same word has identical lines.
 */

export interface WritePadHandle {
  clear: () => void;
  undo: () => void;
}

interface Props {
  entry: WordEntry;
  show: 'blank' | 'ghost' | 'model';
  readOnly?: boolean;
  /** Called when the pad goes from empty to inked or back */
  onInk?: (hasInk: boolean) => void;
  className?: string;
  ref?: Ref<WritePadHandle>;
}

type Pt = [number, number];

const FONT = "700 {size}px Andika, Fredoka, system-ui, sans-serif";
const INK = '#1f3fbf';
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

export function WritePad({ entry, show, readOnly = false, onInk, className, ref }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLCanvasElement>(null);
  const inkRef = useRef<HTMLCanvasElement>(null);
  /** Strokes in 0..1 coordinates, so they survive a resize. */
  const strokes = useRef<Pt[][]>([]);
  const drawing = useRef<Pt[] | null>(null);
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
    ctx.strokeStyle = INK;
    ctx.lineWidth = lineWidth();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const all = drawing.current ? [...strokes.current, drawing.current] : strokes.current;
    for (const s of all) {
      if (s.length === 0) continue;
      ctx.beginPath();
      ctx.moveTo(s[0][0] * size.w, s[0][1] * size.h);
      if (s.length === 1) ctx.lineTo(s[0][0] * size.w + 0.1, s[0][1] * size.h);
      for (let i = 1; i < s.length; i++) ctx.lineTo(s[i][0] * size.w, s[i][1] * size.h);
      ctx.stroke();
    }
  }, [size, lineWidth]);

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
    const L = layoutFor(ctx, entry.word, size.w, size.h);

    const line = (y: number, color: string, width: number, dash: number[] = []) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(10, y);
      ctx.lineTo(size.w - 10, y);
      ctx.stroke();
      ctx.restore();
    };
    line(L.topLine, '#bcd3f5', 2);
    line(L.xLine, '#9cc0f2', 2, [10, 8]);
    line(L.baseline, '#ff7a7a', 3);
    line(L.bottomLine, '#bcd3f5', 2);

    if (show !== 'blank') {
      ctx.font = FONT.replace('{size}', String(L.size));
      ctx.textBaseline = 'alphabetic';
      let x = L.startX;
      for (const g of entry.graphemes) {
        ctx.fillStyle = show === 'ghost' ? GHOST : g.heart ? HEART : MODEL;
        ctx.fillText(g.g, x, L.baseline);
        x += ctx.measureText(g.g).width;
      }
    }
    redrawInk();
  }, [entry, show, size, fontsReady, redrawInk]);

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

  useImperativeHandle(ref, () => ({ clear, undo }), [clear, undo]);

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
