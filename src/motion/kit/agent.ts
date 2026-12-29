import { clamp } from "doomed";
import { C, type Pen } from "./pen";
import { smooth } from "./time";

export interface AgentLook {
  /** The time in seconds, so that it's never quite still. */
  t: number;
  /** What it's looking at, from -1 to 1 each way. */
  look?: readonly [number, number];
  /** From 0 to 1: how hard it's working. Its lamps run around the lens. */
  work?: number;
  /** From 0 to 1: it found that something is still wrong. */
  miss?: number;
  /** From 0 to 1: the outcome is there. */
  reached?: number;
  scale?: number;
  a?: number;
  /** Agents next to each other don't blink together. */
  seed?: number;
  name?: string;
}

const LAMPS = 16;

/** The agent: a small instrument with one lens. The lens turns to its work, and the lamps around it show what it's doing. */
export function agent(p: Pen, x: number, y: number, look: AgentLook): void {
  const { t, work = 0, miss = 0, reached = 0, seed = 0 } = look;
  const [lookX, lookY] = look.look ?? [0, 0];
  p.group({ x, y: y + Math.sin(t * 1.7 + seed * 2.1) * 1.2, a: look.a, scale: look.scale }, () => {
    for (const [grow, a] of [[14, 0.12], [5, 0.28]] as const) p.box(0, 6, 80 + grow, 80 + grow, { r: 20 + grow / 2, fill: C.shadow, a });
    p.box(0, 3, 80, 80, { r: 20, fill: C.shellEdge });
    p.box(0, 0, 80, 80, { r: 20, fill: C.shellHigh, to: C.shell });
    p.dot(0, 0, 33, C.shellEdge);
    p.dot(0, 0, 31, C.glass);
    const head = (t * 1.1 + seed * 0.37) % 1;
    for (let i = 0; i < LAMPS; i++) {
      const angle = (i / LAMPS) * Math.PI * 2 - Math.PI / 2;
      const behind = (head - i / LAMPS + 1) % 1;
      const lit = Math.max(0.16, work * clamp(1 - behind * 2.2, 0, 1), miss, reached);
      p.dot(Math.cos(angle) * 26, Math.sin(angle) * 26, 1.9, reached > 0.5 ? C.outcome : miss > 0.5 ? C.bad : C.ink, lit);
    }
    // The shutter closes for a moment now and then.
    const since = (t + seed * 1.3) % 4.7;
    const open = 1 - smooth(since / 0.09) * (1 - smooth((since - 0.12) / 0.12));
    const [cx, cy] = [clamp(lookX, -1, 1) * 7, clamp(lookY, -1, 1) * 7];
    p.ring(cx * 0.4, cy * 0.4, 18.5, C.line, 1.4);
    p.box(cx, cy, 23, Math.max(2, 23 * open), { r: 11.5, fill: C.dialLow, to: C.glass, edge: reached > 0.5 ? C.outcome : C.ink, edgeWidth: 2 });
    p.box(cx + lookX * 2.5, cy + lookY * 2.5, 8, 8 * open, { r: 4, fill: reached > 0.5 ? C.outcome : C.ink });
    if (look.name) p.text(0, 57, look.name, { size: 12, mono: true, color: C.soft });
  });
}

/** Many agents, too small for their lamps. */
export function smallAgent(p: Pen, x: number, y: number, size: number, look: { t: number; seed?: number; lit?: number; a?: number; toward?: readonly [number, number]; color?: number }): void {
  const { t, seed = 0, lit = 1, toward = [0.5, 0] } = look;
  p.group({ x, y, a: look.a, scale: size / 30 }, () => {
    p.box(0, 2, 30, 30, { r: 8, fill: C.shellEdge });
    p.box(0, 0, 30, 30, { r: 8, fill: C.shellHigh, to: C.shell });
    p.dot(0, 0, 11, C.glass);
    const open = (t + seed * 1.3) % 4.7 < 0.14 ? 0.15 : 1;
    p.ring(toward[0] * 2, toward[1] * 2, 6, look.color ?? C.ink, 1.5, 0.3 + 0.7 * lit);
    p.box(toward[0] * 3, toward[1] * 3, 4.5, 4.5 * open, { r: 2.25, fill: look.color ?? C.ink, a: 0.3 + 0.7 * lit });
  });
}
