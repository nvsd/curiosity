import { C, type Pen } from "../kit/pen";
import type { Clock } from "../kit/time";

/** Two fighters in a match. */
export function match(p: Pen, k: Clock, seed: number, w: number, h: number, polished: number): void {
  p.box(0, 0, w, h, { r: w * 0.03, fill: 0x15121f, to: mixColor(polished), a: 1 });
  const u = w / 300;
  const beat = k.t * 1.5 + seed * 1.3;
  const strike = Math.max(0, Math.sin(beat * Math.PI));
  const left = Math.floor(beat) % 2 === 0;
  const floor = h * 0.36;
  p.box(0, floor + 2 * u, w * 0.94, 2.5 * u, { fill: C.line });
  for (const side of [-1, 1]) {
    p.box(side * 72 * u, -h * 0.39, 118 * u, 8 * u, { r: 3 * u, fill: C.line });
    const life = 1 - (((k.t * 0.05 + seed * 0.3 + (side > 0 ? 0.2 : 0)) % 0.8));
    p.box(side * (72 - (1 - life) * 59) * u, -h * 0.39, 118 * life * u, 8 * u, { r: 3 * u, fill: side < 0 ? C.warm : C.cool });
    const hits = (side < 0) === left;
    const x = side * (46 - (hits ? strike * 22 : -strike * 10)) * u;
    const color = side < 0 ? C.warm : C.cool;
    const lean = hits ? strike * 6 : -strike * 9;
    p.line([x + side * 13 * u, floor, x + side * 4 * u, floor - 24 * u, x - side * 11 * u, floor], color, 7 * u);
    p.line([x + side * 4 * u, floor - 24 * u, x - side * lean * u, floor - 54 * u], color, 11 * u);
    p.dot(x - side * (lean + 2) * u, floor - 70 * u, 10 * u, color);
    p.line([x - side * lean * u, floor - 49 * u, x - side * (18 + (hits ? strike * 26 : 0)) * u, floor - 47 * u], color, 6.5 * u);
    p.line([x - side * lean * u, floor - 47 * u, x - side * 12 * u, floor - 34 * u], color, 6 * u);
  }
  if (strike > 0.86) p.glow((left ? 14 : -14) * u, floor - 48 * u, 34 * u, C.ink, 0.8);
}

const mixColor = (polished: number): number => (polished > 0.5 ? 0x3a1b2c : 0x232634);
