import { lines } from "./cast";
import { C, type Pen } from "./pen";
import { type Clock, mix } from "./time";

/** A wheel with teeth. */
export function gear(p: Pen, x: number, y: number, r: number, turn: number, color: number, teeth = 9): void {
  const points: number[] = [];
  for (let i = 0; i < teeth * 4; i++) {
    const angle = turn + ((i + 0.5) / (teeth * 4)) * Math.PI * 2;
    const far = i % 4 < 2 ? r : r * 0.8;
    points.push(x + Math.cos(angle) * far, y + Math.sin(angle) * far);
  }
  p.shape(points, color);
  p.dot(x, y, r * 0.34, C.bg);
}

/** A page of a plan, with a title that can be read and lines that don't have to be. */
export function card(p: Pen, x: number, y: number, w: number, h: number, title: string, rows: readonly number[] = [], look: { edge?: number; a?: number; scale?: number } = {}): void {
  p.group({ x, y, a: look.a, scale: look.scale }, () => {
    p.box(0, 0, w, h, { r: 10, fill: C.raised, edge: look.edge ?? C.line, edgeWidth: 2 });
    p.text(-w / 2 + 16, -h / 2 + 22, title, { size: 15, bold: true, align: "start" });
    lines(p, -w / 2 + 16, -h / 2 + 46, rows, C.dim, 15, 6);
  });
}

/** A picture of a view, as the agent took it. `kind` makes each one look different. */
export function shot(p: Pen, x: number, y: number, w: number, kind: number, look: { a?: number; scale?: number; turn?: number; edge?: number } = {}): void {
  const h = w * 0.68;
  const color = [C.cool, C.warm, C.good, C.agent][kind % 4]!;
  p.group({ x, y, a: look.a, scale: look.scale, turn: look.turn }, () => {
    p.box(0, 0, w, h, { r: w * 0.06, fill: C.ink, edge: look.edge ?? C.ink, edgeWidth: 2 });
    p.box(0, 0, w * 0.92, h * 0.88, { r: w * 0.04, fill: C.panel });
    view(p, kind, w * 0.92, h * 0.88, color);
  });
}

/** What is on the screen of one of the four views: a chat, issues, changes or a run. */
export function view(p: Pen, kind: number, w: number, h: number, color: number): void {
  const u = w / 100;
  if (kind % 4 === 0) {
    p.box(-14 * u, -h * 0.28, 56 * u, 12 * u, { r: 5 * u, fill: C.raised });
    p.box(16 * u, -h * 0.02, 52 * u, 12 * u, { r: 5 * u, fill: color });
    p.box(-20 * u, h * 0.24, 44 * u, 12 * u, { r: 5 * u, fill: C.raised });
  } else if (kind % 4 === 1) {
    for (let i = 0; i < 4; i++) {
      p.dot(-38 * u, h * (-0.32 + i * 0.21), 3.2 * u, color);
      p.box((-30 + (54 - i * 7) / 2) * u, h * (-0.32 + i * 0.21), (54 - i * 7) * u, 4.5 * u, { r: 2 * u, fill: C.dim });
    }
  } else if (kind % 4 === 2) {
    for (let i = 0; i < 5; i++) p.box((-40 + (70 - (i % 3) * 16) / 2) * u, h * (-0.34 + i * 0.17), (70 - (i % 3) * 16) * u, 6 * u, { r: 2 * u, fill: i % 2 ? C.bad : color, a: 0.8 });
  } else {
    p.line([-38 * u, h * 0.2, -20 * u, -h * 0.05, -4 * u, h * 0.1, 14 * u, -h * 0.25, 38 * u, -h * 0.12], color, 3.4 * u);
    p.box(0, h * 0.34, 76 * u, 3 * u, { r: u, fill: C.line });
  }
}

/** The line of commits, from left to right. */
export function commits(p: Pen, y: number, until: number, a = 1, from = -460, to = 460): void {
  p.line([from, y, to, y], C.line, 4, a, until);
  for (let i = 0; i < 6; i++) {
    const u = (i + 0.5) / 6;
    if (u < until) p.dot(mix(from, to, u), y, 8, C.dim, a);
  }
}

/** A door with a lock that only people can open. */
export function door(p: Pen, x: number, floor: number, name: string, look: { a?: number; turn?: number; drop?: number; red?: number }): void {
  p.group({ x, y: floor + (look.drop ?? 0), a: look.a, turn: look.turn }, () => {
    p.box(0, -92, 104, 184, { r: 8, fill: C.raised, edge: (look.red ?? 0) > 0.3 ? C.bad : C.dim, edgeWidth: 3 });
    p.glow(0, -92, 130, C.bad, (look.red ?? 0) * 0.5);
    p.text(0, -160, name, { size: 15, bold: true });
    p.box(0, -84, 36, 30, { r: 6, fill: C.bad });
    p.line([-11, -98, -11, -110, -5, -117, 5, -117, 11, -110, 11, -98], C.bad, 5);
    p.dot(0, -86, 4, C.bg);
    p.box(0, -34, 72, 24, { r: 6, fill: C.panel, edge: C.dim });
  });
}

/** Seconds that pass, as a ring that fills. */
export function stopwatch(p: Pen, x: number, y: number, r: number, u: number, color: number, text: string, a = 1): void {
  p.ring(x, y, r, C.line, 5, a);
  p.ring(x, y, r, color, 5, a, 0, u);
  p.number(x, y, text, r * 0.8, color, r * 0.1, a);
}

/** A plan that is torn into strips. `u` goes from 0 to 1. */
export function shredded(p: Pen, k: Clock, x: number, y: number, w: number, h: number, u: number, color: number): void {
  const strips = 12;
  for (let i = 0; i < strips; i++) {
    const own = Math.max(0, u * 1.35 - (i % 4) * 0.1);
    p.group({ x: x + ((i + 0.5) / strips - 0.5) * w + k.sway(i, 3) * 9 * own, y: y + own * own * 260, turn: k.sway(i + 4, 3) * 0.6 * own, a: 1 - own * own }, () => {
      p.box(0, 0, w / strips - 1.6 * Math.min(1, own * 8) + 0.6, h, { fill: color });
    });
  }
}
