import { C, type Pen } from "./pen";
import { mix, smooth } from "./time";

/** The result that people asked for: a ring that fills once it's really there. */
export function outcome(p: Pen, x: number, y: number, reached: number, name = "", look: { a?: number; side?: "below" | "right" } = {}): void {
  p.group({ x, y, a: look.a }, () => {
    p.ring(0, 0, 15, C.outcome, 2.5);
    p.dot(0, 0, 8.5 * reached, C.outcome);
    if (look.side === "right") p.text(30, 0, name, { size: 17, align: "start" });
    else p.text(0, 40, name, { size: 17 });
  });
}

/** A path that leaves and arrives level, for work on its way somewhere. */
export function curve(x0: number, y0: number, x1: number, y1: number): number[] {
  const points: number[] = [];
  for (let i = 0; i <= 32; i++) points.push(mix(x0, x1, i / 32), mix(y0, y1, smooth(i / 32)));
  return points;
}

/** Something in the way: a line with its name above it. `open` from 0 to 1 lets work through. */
export function gate(p: Pen, x: number, y: number, half: number, name: string, color: number, a = 1, open = 0): void {
  const gap = open * half * 0.72;
  p.line([x, y - half, x, y - gap], color, 3, a);
  p.line([x, y + gap, x, y + half], color, 3, a);
  p.text(x, y - half - 18, name, { size: 16, color: C.soft, a });
}

/** A line of text that can be crossed out. Text can't be measured here, so the line's length is a close guess. */
export function item(p: Pen, left: number, y: number, text: string, look: { gone?: number; a?: number; size?: number; mono?: boolean; color?: number } = {}): void {
  const { gone = 0, a = 1, size = 17, mono, color = C.ink } = look;
  p.text(left, y, text, { size, align: "start", a: a * mix(1, 0.35, gone), color, ...(mono && { mono }) });
  const wide = text.length * size * (mono ? 0.6 : 0.455);
  p.line([left - 4, y, left + wide + 6, y], C.soft, 1.8, a * 0.8, gone);
}

export function check(p: Pen, x: number, y: number, size: number, until = 1, color: number = C.good, width = 2.4): void {
  p.line([x - size * 0.5, y + size * 0.02, x - size * 0.12, y + size * 0.4, x + size * 0.55, y - size * 0.42], color, width, 1, until);
}
