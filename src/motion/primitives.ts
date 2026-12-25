import { clamp, type Drawing, ease, lerp } from "doomed";
import { normalizeWordKey, type TimedWord } from "../subtitles";
import type { Tone } from "./grammar";

/** The colors that every scene shares. `bg` is the background of the window, because scenes have no frame. */
export const INK = {
  bg: 0x0e0f11,
  card: 0x15171b,
  cardActive: 0x1c1f25,
  border: 0x282d37,
  borderStrong: 0x3b4250,
  text: 0xf2f2ed,
  muted: 0x8d939e,
  accent: 0xe84a1b,
  success: 0x34d399,
  info: 0x60a5fa,
  warning: 0xf59e0b,
  danger: 0xf87171,
  neutral: 0x9aa0ab,
} as const;

export function toneColor(tone: Tone | undefined): number {
  switch (tone) {
    case "accent":
      return INK.accent;
    case "success":
      return INK.success;
    case "info":
      return INK.info;
    case "warning":
      return INK.warning;
    case "danger":
      return INK.danger;
    default:
      return INK.neutral;
  }
}

/** Cartoon Animation Filter (Wang et al., SIGGRAPH 2006) inspired spring curve with punchy overshoot & settle. */
export function cartoonSpring(dtMs: number, durMs = 460): number {
  if (dtMs <= 0) return 0;
  const t = clamp(dtMs / durMs, 0, 1);
  if (t >= 1) return 1;
  return 1 - Math.exp(-5.4 * t) * Math.cos(t * Math.PI * 2.15);
}

/** Volume-preserving squash-and-stretch impulse on module entry. */
export function squashStretch(dtMs: number, durMs = 420): { sx: number; sy: number } {
  if (dtMs <= 0 || dtMs >= durMs) return { sx: 1, sy: 1 };
  const t = dtMs / durMs;
  const impulse = Math.sin(t * Math.PI * 2.5) * Math.exp(-4.5 * t) * 0.045;
  return { sx: 1 + impulse, sy: 1 / (1 + impulse) };
}

export function smooth(dtMs: number, durMs = 360): number {
  if (dtMs <= 0) return 0;
  return ease(clamp(dtMs / durMs, 0, 1), "inOut");
}

/** Resolves an LLM cue word to exact Gemini Transcribe word timestamp, with clean fallback. */
export function resolveCueMs(
  words: readonly TimedWord[],
  trigger: string | undefined,
  fallbackMs: number,
  minMs = 0,
): number {
  if (!trigger || words.length === 0) return Math.max(minMs, fallbackMs);
  const key = normalizeWordKey(trigger);
  if (!key) return Math.max(minMs, fallbackMs);

  const matchesWord = (w: TimedWord) =>
    normalizeWordKey(w.display) === key ||
    w.spoken
      .toLowerCase()
      .split(/\s+/)
      .some((part) => normalizeWordKey(part) === key);

  const exactAfter = words.find((w) => w.start >= minMs - 120 && matchesWord(w));
  if (exactAfter) return exactAfter.start;
  const exactAny = words.find(matchesWord);
  if (exactAny) return exactAny.start;

  if (key.length >= 4) {
    const stem = key.slice(0, Math.max(4, key.length - 1));
    const fuzzy = words.find((w) => normalizeWordKey(w.display).startsWith(stem));
    if (fuzzy) return fuzzy.start;
  }
  return Math.max(minMs, fallbackMs);
}

/** Deterministic word-wrapper so canvas labels never overflow their module bounds. */
export function wrapLines(text: string, maxChars: number, maxLines = 2): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (lines.length === maxLines) break;
      current = word.length > maxChars ? `${word.slice(0, Math.max(1, maxChars - 1))}…` : word;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);

  if (lines.length === maxLines) {
    const joined = lines.join(" ");
    if (joined.length < clean.length - 2 && !lines[maxLines - 1]!.endsWith("…")) {
      const last = lines[maxLines - 1]!;
      lines[maxLines - 1] = last.length >= maxChars ? `${last.slice(0, maxChars - 1)}…` : `${last}…`;
    }
  }
  return lines;
}

/** Draws the optional short header of a scene. */
export function drawKicker(shapes: Drawing[], width: number, kicker: string | undefined): void {
  if (kicker) shapes.push({ x: width / 2, y: 14, text: kicker, size: "xs", color: INK.muted, align: "center" });
}

interface CardText {
  label: string;
  sub?: string;
  metric?: string;
}

const labelLines = (label: string, w: number) => wrapLines(label, Math.max(10, Math.floor((w - 28) / 8.5)), 2);
const subLines = (sub: string, w: number) => wrapLines(sub, Math.max(14, Math.floor((w - 28) / 7.2)), 2);

/** How high cards have to be for the one with the most text. */
export function cardHeight(cards: readonly CardText[], w: number): number {
  const heights = cards.map(
    ({ label, sub, metric }) => (metric ? 34 : 14) + labelLines(label, w).length * 20 + (sub ? 6 + subLines(sub, w).length * 16 : 0) + 16,
  );
  return Math.max(64, ...heights);
}

/** Draws one item of a scene. The border says which one the narrator talks about, and a line strikes out a rejected one. */
export function drawModuleCard(
  shapes: Drawing[],
  cx: number,
  cy: number,
  w: number,
  h: number,
  accent: number,
  opts: { enterDt: number; active: boolean; rejectP?: number; indexTag?: string; metric?: string; label: string; sub?: string },
): void {
  const springP = cartoonSpring(opts.enterDt, 460);
  const { sx, sy } = squashStretch(opts.enterDt, 420);
  const rejectP = opts.rejectP ?? 0;
  const alpha = clamp(springP * 1.25, 0, 1) * lerp(1, 0.28, rejectP);
  if (alpha <= 0.02) return;

  const rw = w * lerp(0.86, 1, springP) * sx;
  const rh = h * lerp(0.86, 1, springP) * sy;
  const x = cx - rw / 2;
  const y = cy - rh / 2 + lerp(18, 0, springP);

  shapes.push(
    {
      box: true,
      x,
      y,
      width: rw,
      height: rh,
      radius: 8,
      color: opts.active ? INK.cardActive : INK.card,
      border: opts.active ? accent : INK.borderStrong,
      borderWidth: opts.active ? 1.5 : 1,
      alpha,
    },
  );

  let textStartY = y + 14;
  if (opts.indexTag || opts.metric) {
    if (opts.indexTag) {
      shapes.push({ x: x + 14, y: y + 12, text: opts.indexTag, size: "xs", color: accent, bold: true, alpha });
    }
    if (opts.metric) {
      shapes.push({
        x: x + rw - 14,
        y: y + 12,
        text: opts.metric,
        size: "xs",
        color: opts.active ? INK.text : INK.muted,
        bold: true,
        align: "end",
        alpha,
      });
    }
    textStartY = y + 34;
  }

  const titleLines = labelLines(opts.label, w);
  titleLines.forEach((line, i) => {
    shapes.push({ x: x + 14, y: textStartY + i * 20, text: line, size: "md", color: INK.text, bold: true, alpha });
  });

  if (opts.sub) {
    const subStartY = textStartY + titleLines.length * 20 + 6;
    subLines(opts.sub, w).forEach((line, i) => {
      if (subStartY + i * 16 < y + rh - 10) {
        shapes.push({ x: x + 14, y: subStartY + i * 16, text: line, size: "xs", color: INK.muted, alpha });
      }
    });
  }

  if (rejectP > 0.05) {
    const p = smooth(rejectP * 320, 320);
    shapes.push({
      points: [x + 12, y + 12, lerp(x + 12, x + rw - 12, p), lerp(y + 12, y + rh - 12, p)],
      stroke: 2.5,
      color: INK.danger,
      alpha: 0.9 * p,
    });
  }
}

/** Draws an animated horizontal arrow between two modules with a traveling luminous signal pulse. */
export function drawFlowArrow(
  shapes: Drawing[],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  progress: number,
  atMs: number,
  accent: number,
): void {
  if (progress <= 0.05 || x2 <= x1 + 6) return;
  const ex = lerp(x1, x2, progress);
  const ey = lerp(y1, y2, progress);
  shapes.push({ points: [x1, y1, ex, ey], stroke: 1.75, color: INK.borderStrong, alpha: 0.9 * progress });

  if (progress > 0.75) {
    const headAlpha = (progress - 0.75) / 0.25;
    shapes.push({ points: [ex - 7, ey - 4.5, ex, ey, ex - 7, ey + 4.5], stroke: 1.75, color: accent, alpha: 0.95 * headAlpha });
    const u = ((atMs / 1350) % 1 + 1) % 1;
    const px = lerp(x1 + 3, x2 - 5, u);
    const py = lerp(y1, y2, u);
    shapes.push(
      { circle: true, x: px, y: py, radius: 5, color: accent, alpha: 0.25 * headAlpha },
      { circle: true, x: px, y: py, radius: 2.6, color: INK.text, alpha: 0.95 * headAlpha },
    );
  }
}
