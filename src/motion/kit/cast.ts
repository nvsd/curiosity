import { clamp } from "doomed";
import { C, type Pen } from "./pen";
import { chance, type Clock, mix } from "./time";

export interface Pose {
  /** Where the eyes look, from -1 to 1. */
  lookX?: number;
  lookY?: number;
  /** Over 1 is wide and low, under 1 is narrow and high. */
  squash?: number;
  turn?: number;
  mood?: "calm" | "happy" | "tired" | "hurt" | "wide";
  color?: number;
  a?: number;
  /** Without light around it. */
  plain?: boolean;
  seed?: number;
}

/** The agent, or another model: a ball with eyes. `y` is where it stands. */
export function agent(p: Pen, k: Clock, x: number, y: number, r: number, pose: Pose = {}): void {
  const { lookX = 0, lookY = 0, squash = 1, turn = 0, mood = "calm", color = C.agent, a = 1, plain, seed = 1 } = pose;
  if (a <= 0.01) return;
  const breath = 1 + Math.sin(k.t * 2.6 + seed) * 0.018;
  const [rx, ry] = [r * squash, (r * breath) / squash];
  const cy = y - ry;
  p.group({ a }, () => {
    if (!plain) p.glow(x, cy, r * 2.7, color, 0.26);
    p.oval(x, cy, rx, ry, color, 1, turn);
    p.oval(x - rx * 0.3, cy - ry * 0.5, rx * 0.34, ry * 0.17, 0xffffff, 0.2, turn - 0.45);
    if (r < 5) return;
    const blink = mood === "calm" || mood === "wide" ? blinkAt(k.t, seed) : 1;
    const [ex, ey] = [x + lookX * rx * 0.3, cy - ry * 0.08 + lookY * ry * 0.26];
    for (const side of [-1, 1]) {
      const eyeX = ex + side * rx * 0.3;
      if (mood === "happy") p.line([-1, -0.7, -0.35, 0, 0.35, 0.7, 1].flatMap((u) => [eyeX + u * r * 0.16, ey + r * (0.2 * u * u - 0.12)]), C.bg, r * 0.1);
      else if (mood === "tired") p.line([eyeX - r * 0.15, ey, eyeX + r * 0.15, ey], C.bg, r * 0.11);
      else if (mood === "hurt") p.line([eyeX - side * r * 0.13, ey, eyeX + side * r * 0.12, ey - r * 0.13, eyeX - side * r * 0.13, ey, eyeX + side * r * 0.12, ey + r * 0.13], C.bg, r * 0.1);
      else {
        const size = mood === "wide" ? 1.25 : 1;
        p.oval(eyeX, ey, r * 0.19 * size, r * 0.25 * size * blink, C.ink);
        if (blink > 0.4) p.oval(eyeX + lookX * r * 0.08, ey + lookY * r * 0.1, r * 0.095, r * 0.125, C.bg);
      }
    }
  });
}

function blinkAt(t: number, seed: number): number {
  const every = 3.4 + chance(seed) * 1.6;
  const u = (t + seed * 1.7) % every;
  return u < 0.16 ? Math.max(0.08, Math.abs(u - 0.08) / 0.08) : 1;
}

/** The person who watches: an eye. `open` from 0 to 1. */
export function eye(p: Pen, k: Clock, x: number, y: number, r: number, lookX = 0, lookY = 0, open = 1, color: number = C.ink): void {
  const height = r * 0.62 * open * (blinkAt(k.t, 8) < 0.6 ? 0.2 : 1);
  const outline: number[] = [];
  for (let i = 0; i <= 48; i++) {
    const u = i <= 24 ? i / 24 : (48 - i) / 24;
    outline.push(x - r + 2 * r * u, y + (i <= 24 ? -1 : 1) * Math.sin(u * Math.PI) * height);
  }
  p.glow(x, y, r * 2.2, color, 0.14 * open);
  p.shape(outline, color);
  if (height < r * 0.25) return;
  p.dot(x + lookX * r * 0.34, y + lookY * height * 0.35, r * 0.36, C.bg);
  p.dot(x + lookX * r * 0.34 + r * 0.1, y + lookY * height * 0.35 - r * 0.1, r * 0.09, color);
}

/** A mouse pointer with its tip at x, y. `click` goes from 0 to 1. */
export function pointer(p: Pen, x: number, y: number, click = 0, scale = 1, a = 1): void {
  if (click > 0 && click < 1) p.ring(x, y, mix(5, 30, click) * scale, C.ink, 2.4 * scale, (1 - click) * a);
  p.group({ x, y, scale: scale * (1 - Math.sin(clamp(click * 2, 0, 1) * Math.PI) * 0.16), a }, () => {
    p.shape([0, 0, 0, 25, 6, 19.5, 10.5, 29, 15, 27, 10.6, 17.8, 18.5, 17.5], C.ink, 1, C.bg, 2);
  });
}

/** An app window. Its content is drawn from the middle of the room below its bar. */
export function appWindow(p: Pen, x: number, y: number, w: number, h: number, content?: () => void, look: { edge?: number; fill?: number; a?: number; turn?: number; scale?: number } = {}): void {
  p.group({ x, y, a: look.a, turn: look.turn, scale: look.scale }, () => {
    p.box(0, 10, w + 14, h + 12, { r: 16, fill: 0x000000, a: 0.28 });
    p.box(0, 0, w, h, { r: 12, fill: look.fill ?? C.panel, edge: look.edge ?? C.line });
    p.box(0, -h / 2 + 24, w - 3, 1.2, { fill: C.line, a: 0.8 });
    for (let i = 0; i < 3; i++) p.dot(-w / 2 + 15 + i * 12, -h / 2 + 12.5, 3.6, C.dim);
    if (content) p.group({ y: 12 }, content);
  });
}

/** Lines of text that nobody has to read. */
export function lines(p: Pen, left: number, top: number, widths: readonly number[], color: number = C.dim, gap = 13, height = 6, a = 1): void {
  widths.forEach((w, i) => p.box(left + w / 2, top + i * gap, w, height, { r: height / 2, fill: color, a }));
}

/** A check mark that draws itself. */
export function check(p: Pen, x: number, y: number, size: number, until = 1, color: number = C.good, width = size * 0.2): void {
  p.line([x - size * 0.5, y + size * 0.02, x - size * 0.12, y + size * 0.4, x + size * 0.55, y - size * 0.42], color, width, 1, until);
}

export function cross(p: Pen, x: number, y: number, size: number, color: number = C.bad, width = size * 0.2, a = 1): void {
  p.line([x - size / 2, y - size / 2, x + size / 2, y + size / 2], color, width, a);
  p.line([x + size / 2, y - size / 2, x - size / 2, y + size / 2], color, width, a);
}

/** Bits that fly away from a moment. */
export function burst(p: Pen, k: Clock, at: number, x: number, y: number, look: { count?: number; color?: number; speed?: number; seconds?: number; fall?: number; size?: number; seed?: number; from?: number; to?: number } = {}): void {
  const { count = 14, color = C.ink, speed = 170, seconds = 0.8, fall = 260, size = 4, seed = 3, from = 0, to = Math.PI * 2 } = look;
  const age = k.t - at;
  if (age <= 0 || age >= seconds) return;
  const u = age / seconds;
  for (let i = 0; i < count; i++) {
    const angle = from + (to - from) * ((i + chance(seed + i)) / count);
    const v = speed * (0.45 + chance(seed + i * 7) * 0.75);
    const far = (v * (1 - (1 - u) ** 2) * seconds) / 1.4;
    p.dot(x + Math.cos(angle) * far, y + Math.sin(angle) * far + (fall * age * age) / 2, size * (1 - u) * (0.5 + chance(seed + i * 3)), color);
  }
}

/** The ground, which fades away at both ends. */
export function ground(p: Pen, y: number, a = 1, color: number = C.line): void {
  p.box(-350, y, 700, 2, { fill: color, toAlpha: 0, angle: 270, a });
  p.box(350, y, 700, 2, { fill: color, toAlpha: 0, angle: 90, a });
}

export function shadow(p: Pen, x: number, y: number, r: number, a = 0.5): void {
  p.oval(x, y + 3, r, r * 0.16, 0x000000, a);
}
