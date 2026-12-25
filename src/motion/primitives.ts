import { clamp, type Drawing, ease, lerp } from "doomed";
import { normalizeWordKey, type TimedWord } from "../subtitles";
import type { Tone } from "./grammar";

/** Consistent Teenage Engineering OP-XY / Braun OLED palette shared by every beat. */
export const OLED = {
  bg: 0x070809,
  grid: 0x181c24,
  card: 0x121419,
  cardActive: 0x191d24,
  border: 0x282d37,
  borderStrong: 0x3b4250,
  text: 0xf2f2ed,
  muted: 0x8d939e,
  dim: 0x4b515d,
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
      return OLED.accent;
    case "success":
      return OLED.success;
    case "info":
      return OLED.info;
    case "warning":
      return OLED.warning;
    case "danger":
      return OLED.danger;
    default:
      return OLED.neutral;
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

function formatTimecode(ms: number): string {
  const sec = Math.max(0, ms) / 1000;
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${String(mins).padStart(2, "0")}:${rem.toFixed(1).padStart(4, "0")}`;
}

/** Draws the recessed OP-XY OLED backdrop, dot-matrix grid, and top telemetry bar. */
export function drawOledChrome(
  shapes: Drawing[],
  width: number,
  height: number,
  kicker: string,
  kindLabel: string,
  atMs: number,
): void {
  shapes.push({
    box: true,
    x: 0,
    y: 0,
    width,
    height,
    color: OLED.bg,
    border: OLED.border,
    borderWidth: 1,
    radius: 8,
  });

  for (let gx = 28; gx < width - 20; gx += 36) {
    for (let gy = 48; gy < height - 18; gy += 32) {
      shapes.push({ circle: true, x: gx, y: gy, radius: 0.9, color: OLED.grid, alpha: 0.9 });
    }
  }

  const pulse = 0.65 + 0.35 * Math.sin(atMs / 420);
  shapes.push(
    { circle: true, x: 20, y: 21, radius: 3.5, color: OLED.accent, alpha: pulse },
    { x: 31, y: 14, text: (kicker || kindLabel).toUpperCase(), size: "xs", color: OLED.muted, mono: true, bold: true },
    {
      x: width - 16,
      y: 14,
      text: `${kindLabel.toUpperCase()} · ${formatTimecode(atMs)}`,
      size: "xs",
      color: OLED.dim,
      mono: true,
      align: "end",
    },
    { box: true, x: 14, y: 34, width: width - 28, height: 1, color: OLED.border, alpha: 0.55 },
  );
}

/** Draws a crisp elevated OLED module card with top LED bar, active glow, and optional rejection strike. */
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

  if (opts.active && rejectP < 0.2) {
    shapes.push({ box: true, x: x - 4, y: y - 4, width: rw + 8, height: rh + 8, radius: 12, color: accent, alpha: 0.14 * alpha });
  }

  shapes.push(
    {
      box: true,
      x,
      y,
      width: rw,
      height: rh,
      radius: 8,
      color: opts.active ? OLED.cardActive : OLED.card,
      border: opts.active ? accent : OLED.borderStrong,
      borderWidth: opts.active ? 1.5 : 1,
      alpha,
    },
    {
      box: true,
      x: x + 12,
      y: y + 1,
      width: Math.max(12, rw - 24),
      height: 2,
      radius: 1,
      color: accent,
      alpha: (opts.active ? 0.95 : 0.45) * alpha,
    },
  );

  let textStartY = y + 14;
  if (opts.indexTag || opts.metric) {
    if (opts.indexTag) {
      shapes.push({ x: x + 14, y: y + 12, text: opts.indexTag, size: "xs", color: accent, mono: true, bold: true, alpha });
    }
    if (opts.metric) {
      shapes.push({
        x: x + rw - 14,
        y: y + 12,
        text: opts.metric.toUpperCase(),
        size: "xs",
        color: opts.active ? OLED.text : OLED.muted,
        mono: true,
        bold: true,
        align: "end",
        alpha,
      });
    }
    textStartY = y + 34;
  }

  const titleLines = wrapLines(opts.label, Math.max(10, Math.floor((rw - 28) / 8.5)), 2);
  titleLines.forEach((line, i) => {
    shapes.push({ x: x + 14, y: textStartY + i * 20, text: line, size: "md", color: OLED.text, bold: true, alpha });
  });

  if (opts.sub) {
    const subStartY = textStartY + titleLines.length * 20 + 6;
    const subLines = wrapLines(opts.sub, Math.max(14, Math.floor((rw - 28) / 7.2)), 2);
    subLines.forEach((line, i) => {
      if (subStartY + i * 16 < y + rh - 14) {
        shapes.push({ x: x + 14, y: subStartY + i * 16, text: line, size: "xs", color: OLED.muted, alpha });
      }
    });
  }

  if (rejectP > 0.05) {
    const p = smooth(rejectP * 320, 320);
    shapes.push({
      points: [x + 12, y + 12, lerp(x + 12, x + rw - 12, p), lerp(y + 12, y + rh - 12, p)],
      stroke: 2.5,
      color: OLED.danger,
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
  shapes.push({ points: [x1, y1, ex, ey], stroke: 1.75, color: OLED.borderStrong, alpha: 0.9 * progress });

  if (progress > 0.75) {
    const headAlpha = (progress - 0.75) / 0.25;
    shapes.push({ points: [ex - 7, ey - 4.5, ex, ey, ex - 7, ey + 4.5], stroke: 1.75, color: accent, alpha: 0.95 * headAlpha });
    const u = ((atMs / 1350) % 1 + 1) % 1;
    const px = lerp(x1 + 3, x2 - 5, u);
    const py = lerp(y1, y2, u);
    shapes.push(
      { circle: true, x: px, y: py, radius: 5, color: accent, alpha: 0.25 * headAlpha },
      { circle: true, x: px, y: py, radius: 2.6, color: OLED.text, alpha: 0.95 * headAlpha },
    );
  }
}
