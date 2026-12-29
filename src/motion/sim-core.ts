import { clamp, type Drawing, ease, lerp } from "doomed";
import type { TimedWord } from "../subtitles";
import type { SimScene } from "./grammar";
import { INK, resolveCueMs } from "./primitives";

export interface SimCtx {
  shapes: Drawing[];
  w: number;
  h: number;
  cx: number;
  cy: number;
  atMs: number;
  durMs: number;
  words: readonly TimedWord[];
  cues: Record<string, string>;
  /** Resolves a named cue word to ms, falling back to `fallbackFrac * durMs`. */
  cue: (name: string, fallbackFrac: number) => number;
  /** Smooth 0..1 progress starting at `startMs` over `spanMs`. */
  prog: (startMs: number, spanMs?: number) => number;
  /** Smooth 0..1 progress between two timestamps. */
  between: (aMs: number, bMs: number) => number;
}

export function createSimCtx(
  shapes: Drawing[],
  scene: SimScene,
  w: number,
  h: number,
  words: readonly TimedWord[],
  durMs: number,
  atMs: number,
): SimCtx {
  const cues = scene.cues ?? {};
  const cache = new Map<string, number>();
  const cue = (name: string, fallbackFrac: number): number => {
    const hit = cache.get(name);
    if (hit !== undefined) return hit;
    const ms = resolveCueMs(words, cues[name], Math.round(durMs * fallbackFrac));
    cache.set(name, ms);
    return ms;
  };
  const prog = (startMs: number, spanMs = 600): number => ease(clamp((atMs - startMs) / Math.max(1, spanMs), 0, 1), "inOut");
  const between = (aMs: number, bMs: number): number => ease(clamp((atMs - aMs) / Math.max(1, bMs - aMs), 0, 1), "inOut");
  return { shapes, w, h, cx: w / 2, cy: h / 2, atMs, durMs, words, cues, cue, prog, between };
}

/** Quadratic Bezier evaluation at u in [0, 1]. */
export function quadPt(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, u: number): { x: number; y: number } {
  const t = clamp(u, 0, 1);
  const inv = 1 - t;
  return {
    x: inv * inv * x0 + 2 * inv * t * cx + t * t * x1,
    y: inv * inv * y0 + 2 * inv * t * cy + t * t * y1,
  };
}

/** Draws a smooth quadratic Bezier polyline from u=0 to u=maxU. */
export function drawCurve(
  shapes: Drawing[],
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  opts: { color: number; stroke?: number; alpha?: number; maxU?: number; steps?: number },
): void {
  const maxU = clamp(opts.maxU ?? 1, 0, 1);
  if (maxU <= 0.01) return;
  const steps = opts.steps ?? 20;
  const pts: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const p = quadPt(x0, y0, cx, cy, x1, y1, (i / steps) * maxU);
    pts.push(p.x, p.y);
  }
  shapes.push({ points: pts, stroke: opts.stroke ?? 2, color: opts.color, alpha: opts.alpha ?? 1 });
}

/** Draws a compact labeled pill badge centered at (cx, cy). */
export function drawPill(
  shapes: Drawing[],
  cx: number,
  cy: number,
  text: string,
  opts: { color?: number; bg?: number; border?: number; alpha?: number; w?: number } = {},
): void {
  const a = opts.alpha ?? 1;
  if (a <= 0.02) return;
  const pw = opts.w ?? Math.max(68, text.length * 7.6 + 22);
  const ph = 24;
  shapes.push(
    {
      box: true,
      x: cx - pw / 2,
      y: cy - ph / 2,
      width: pw,
      height: ph,
      radius: 12,
      color: opts.bg ?? INK.card,
      border: opts.border ?? opts.color ?? INK.borderStrong,
      borderWidth: 1.2,
      alpha: a,
    },
    {
      x: cx,
      y: cy - 6.5,
      text,
      size: "xs",
      color: opts.color ?? INK.text,
      mono: true,
      bold: true,
      align: "center",
      alpha: a,
    },
  );
}

/** Draws a crisp pointer cursor with optional click ripple at (x, y). */
export function drawCursor(shapes: Drawing[], x: number, y: number, clickP = 0, alpha = 1): void {
  if (alpha <= 0.02) return;
  if (clickP > 0.02 && clickP < 0.98) {
    shapes.push({
      circle: true,
      x,
      y,
      radius: lerp(4, 24, clickP),
      color: INK.bg,
      border: INK.accent,
      borderWidth: 2,
      alpha: (1 - clickP) * 0.9 * alpha,
    });
  }
  shapes.push({
    points: [x, y, x, y + 17, x + 4.5, y + 13, x + 8, y + 19, x + 10.5, y + 17.5, x + 7.2, y + 11.8, x + 12.5, y + 11.5, x, y],
    color: INK.bg,
    stroke: 1.5,
    fill: INK.text,
    alpha,
  });
}

/** Draws a glowing moving energy packet / agent dot at (x, y). */
export function drawAgentDot(shapes: Drawing[], x: number, y: number, color: number, radius = 7, alpha = 1): void {
  if (alpha <= 0.02) return;
  shapes.push(
    { circle: true, x, y, radius: radius * 2.2, color, alpha: 0.18 * alpha },
    { circle: true, x, y, radius, color, alpha },
    { circle: true, x, y, radius: radius * 0.42, color: INK.text, alpha: 0.95 * alpha },
  );
}

/** Draws a clean miniature window frame with traffic-light dots and title bar. */
export function drawMiniWindow(
  shapes: Drawing[],
  x: number,
  y: number,
  w: number,
  h: number,
  title: string,
  opts: { border?: number; alpha?: number; flash?: number } = {},
): void {
  const a = opts.alpha ?? 1;
  if (a <= 0.02) return;
  shapes.push(
    { box: true, x, y, width: w, height: h, radius: 10, color: INK.card, border: opts.border ?? INK.borderStrong, borderWidth: 1.5, alpha: a },
    { box: true, x, y: y + 26, width: w, height: 1, color: INK.border, alpha: 0.7 * a },
    { circle: true, x: x + 13, y: y + 13, radius: 3.2, color: INK.borderStrong, alpha: a },
    { circle: true, x: x + 24, y: y + 13, radius: 3.2, color: INK.borderStrong, alpha: a },
    { circle: true, x: x + 35, y: y + 13, radius: 3.2, color: INK.borderStrong, alpha: a },
    { x: x + w / 2, y: y + 7, text: title, size: "xs", color: INK.muted, mono: true, align: "center", alpha: a },
  );
  if (opts.flash && opts.flash > 0.02) {
    shapes.push({ box: true, x, y, width: w, height: h, radius: 10, color: INK.text, alpha: opts.flash * 0.35 });
  }
}

/** Draws a circular progress ring approximated cleanly with polyline segments. */
export function drawRing(
  shapes: Drawing[],
  cx: number,
  cy: number,
  radius: number,
  frac: number,
  color: number,
  stroke = 3,
  alpha = 1,
): void {
  const f = clamp(frac, 0, 1);
  if (f <= 0.01 || alpha <= 0.02) return;
  const steps = Math.max(8, Math.round(48 * f));
  const pts: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const ang = -Math.PI / 2 + (i / steps) * Math.PI * 2 * f;
    pts.push(cx + Math.cos(ang) * radius, cy + Math.sin(ang) * radius);
  }
  shapes.push({ points: pts, stroke, color, alpha });
}
