import { clamp } from "doomed";
import { C, type Pen } from "./pen";
import { mix } from "./time";

/** The case of a machine: a pale plate with its name printed on it. Its parts are drawn from its middle. */
export function unit(p: Pen, x: number, y: number, w: number, h: number, name: string, parts?: () => void, look: { model?: string; a?: number; scale?: number; r?: number } = {}): void {
  p.group({ x, y, a: look.a, scale: look.scale }, () => {
    const r = look.r ?? 14;
    for (const [grow, a] of [[22, 0.1], [12, 0.16], [4, 0.3]] as const) p.box(0, 9, w + grow, h + grow, { r: r + grow / 2, fill: C.shadow, a });
    p.box(0, 3, w, h, { r, fill: C.shellEdge });
    p.box(0, 0, w, h, { r, fill: C.shellHigh, to: C.shell });
    if (name) p.text(-w / 2 + 16, -h / 2 + 15, name, { size: 12, mono: true, align: "start", color: C.print });
    if (look.model) p.text(w / 2 - 16, -h / 2 + 15, look.model, { size: 12, mono: true, align: "end", color: C.printSoft });
    parts?.();
  });
}

/** A black display. Its content is drawn from its middle. */
export function display(p: Pen, x: number, y: number, w: number, h: number, content?: () => void, look: { r?: number; grid?: boolean; a?: number } = {}): void {
  p.group({ x, y, a: look.a }, () => {
    const r = look.r ?? 7;
    p.box(0, 0, w + 5, h + 5, { r: r + 2.5, fill: C.shellEdge, to: C.shellHigh });
    p.box(0, 0, w, h, { r, fill: C.glass });
    if (look.grid) for (let gx = -w / 2 + 16; gx < w / 2 - 6; gx += 24) for (let gy = -h / 2 + 16; gy < h / 2 - 6; gy += 24) p.dot(gx, gy, 0.8, C.line);
    content?.();
  });
}

/** A key that goes down when it's pressed. */
export function keycap(p: Pen, x: number, y: number, w: number, h: number, name = "", look: { down?: number; dark?: boolean; color?: number; a?: number; size?: number } = {}): void {
  const down = look.down ?? 0;
  p.group({ x, y, a: look.a }, () => {
    const face = look.color ?? (look.dark ? C.raised : C.key);
    p.box(0, 1, w + 4, h + 5, { r: 7, fill: C.shellDeep });
    p.box(0, 2.5, w, h, { r: 5.5, fill: look.dark || look.color !== undefined ? C.glass : C.shellEdge });
    p.box(0, mix(-1.5, 1.5, down), w, h, { r: 5.5, fill: face });
    if (name) p.text(0, mix(-1.5, 1.5, down), name, { size: look.size ?? 12, mono: true, color: look.dark || look.color !== undefined ? C.ink : C.print });
  });
}

/** A dial. `value` goes from 0 to 1, over three quarters of a turn. */
export function knob(p: Pen, x: number, y: number, r: number, value: number, look: { name?: string; color?: number; ticks?: number; a?: number } = {}): void {
  p.group({ x, y, a: look.a }, () => {
    const ticks = look.ticks ?? 11;
    for (let i = 0; i < ticks; i++) {
      const [cos, sin] = turned(i / (ticks - 1));
      p.line([cos * (r + 4), sin * (r + 4), cos * (r + 8), sin * (r + 8)], C.printSoft, 1.2);
    }
    p.box(0, 3.5, r * 2, r * 2, { r, fill: C.shadow, a: 0.35 });
    p.box(0, 0, r * 2, r * 2, { r, fill: look.color ?? C.dial, to: look.color ?? C.dialLow });
    p.ring(0, 0, r * 0.8, C.shadow, 1, 0.35);
    const [cos, sin] = turned(value);
    p.line([cos * r * 0.3, sin * r * 0.3, cos * r * 0.88, sin * r * 0.88], C.ink, Math.max(2, r * 0.12));
    if (look.name) p.text(0, r + 21, look.name, { size: 12, mono: true, color: C.print });
  });
}

const turned = (u: number): [number, number] => {
  const angle = (0.375 + clamp(u, 0, 1) * 0.75) * Math.PI * 2;
  return [Math.cos(angle), Math.sin(angle)];
};

/** A small lamp in the case. */
export function lamp(p: Pen, x: number, y: number, on: number, color: number = C.ink, r = 3.5): void {
  p.dot(x, y, r + 1.5, C.shellDeep);
  p.dot(x, y, r, C.glass);
  p.dot(x, y, r, color, on);
  p.dot(x, y, r * 2.6, color, on * 0.16);
}

/** A row of segments that light up one after another. */
export function meter(p: Pen, left: number, y: number, w: number, count: number, value: number, color: number, look: { height?: number; a?: number } = {}): void {
  const step = w / count;
  for (let i = 0; i < count; i++) p.box(left + step * (i + 0.5), y, step - 2.5, look.height ?? 10, { r: 1.5, fill: i < value * count ? color : C.raised, a: look.a });
}

/** A socket in the case. */
export function jack(p: Pen, x: number, y: number, name = "", look: { a?: number; dark?: boolean; above?: boolean } = {}): void {
  p.dot(x, y, 10, look.dark ? C.line : C.shellDeep, look.a);
  p.dot(x, y, 8, look.dark ? C.raised : C.shellEdge, look.a);
  p.dot(x, y, 5, C.glass, look.a);
  if (name) p.text(x, y + (look.above ? -20 : 20), name, { size: 12, mono: true, color: look.dark ? C.soft : C.print, a: look.a });
}

/** The points of a cable that hangs between two sockets. */
export function hang(x0: number, y0: number, x1: number, y1: number, sag = 40): number[] {
  const points: number[] = [];
  for (let i = 0; i <= 28; i++) {
    const u = i / 28;
    points.push(mix(x0, x1, u), mix(y0, y1, u) + sag * 4 * u * (1 - u));
  }
  return points;
}

/** A cable along points. `flow` is the time in seconds, and sends signals along it. */
export function cable(p: Pen, points: readonly number[], color: number, look: { until?: number; a?: number; flow?: number; speed?: number; width?: number } = {}): void {
  const { until = 1, a = 1, width = 5 } = look;
  p.line(points, C.shadow, width + 3, a * 0.5, until);
  p.line(points, color, width, a, until);
  if (until > 0.02) {
    p.dot(points[0]!, points[1]!, width * 0.95, color, a);
    if (until >= 1) p.dot(points[points.length - 2]!, points[points.length - 1]!, width * 0.95, color, a);
  }
  if (look.flow === undefined || until < 1) return;
  for (let i = 0; i < 3; i++) {
    const [x, y] = along(points, (look.flow * (look.speed ?? 0.6) + i / 3) % 1);
    p.dot(x, y, width * 0.36, C.ink, a);
  }
}

/** Where a path is after a part of its points. */
export function along(points: readonly number[], u: number): [number, number] {
  const last = points.length / 2 - 1;
  const at = clamp(u, 0, 1) * last;
  const i = Math.min(Math.floor(at), last - 1);
  return [mix(points[i * 2]!, points[i * 2 + 2]!, at - i), mix(points[i * 2 + 1]!, points[i * 2 + 3]!, at - i)];
}

/** Small holes, like those over a speaker. */
export function grille(p: Pen, x: number, y: number, columns: number, rows: number, gap = 8): void {
  for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) p.dot(x + (i - (columns - 1) / 2) * gap, y + (j - (rows - 1) / 2) * gap, 1.7, C.shellDeep);
}
