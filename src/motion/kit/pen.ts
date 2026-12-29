import { clamp, type CanvasColor, type Drawing } from "doomed";
import { DIGITS } from "./digits";

/** The colors of the illustrated scenes. The agent is the only thing in vermilion, so people always find it. */
export const C = {
  bg: 0x0e0f11,
  floor: 0x17191e,
  panel: 0x1a1d23,
  raised: 0x262a32,
  line: 0x3a404c,
  dim: 0x5d6472,
  soft: 0x969ca8,
  ink: 0xf2f2ed,
  agent: 0xf0531f,
  agentDark: 0xb93510,
  good: 0x34d399,
  bad: 0xff5a70,
  onPaper: 0x1b1d22,
  cool: 0x5aa9ff,
  warm: 0xf6b13c,
} as const;

/** Scenes are drawn in a room of this size, with 0, 0 in its middle. */
export const ROOM = { width: 1000, height: 480 } as const;

const TEXT_PX = { xs: 12, sm: 14, md: 16, lg: 20, xl: 28 } as const;
const SIZES = Object.entries(TEXT_PX) as [keyof typeof TEXT_PX, number][];

interface Frame {
  x: number;
  y: number;
  scale: number;
  turn: number;
  alpha: number;
}

export interface BoxLook {
  r?: number;
  fill?: number;
  to?: number;
  toAlpha?: number;
  angle?: number;
  edge?: number;
  edgeWidth?: number;
  a?: number;
}

export interface TextLook {
  size?: number;
  color?: CanvasColor;
  bold?: boolean;
  mono?: boolean;
  align?: "start" | "center" | "end";
  a?: number;
}

/** Draws in the room of a scene, wherever the camera is. Everything has its middle at x, y. */
export class Pen {
  readonly shapes: Drawing[];
  private frame: Frame;
  private readonly frames: Frame[] = [];

  constructor(shapes: Drawing[], private readonly width: number, private readonly height: number) {
    this.shapes = shapes;
    this.frame = { x: width / 2, y: height / 2, scale: Math.min(width / ROOM.width, height / ROOM.height), turn: 0, alpha: 1 };
  }

  /** Lets everything fade away at the top and the bottom, because the room has no frame. */
  finish(): void {
    const { width, height } = this;
    const deep = Math.min(44, height * 0.09);
    const fade = { box: true, x: 0, width, height: deep, color: "background" } as const;
    this.shapes.push({ ...fade, y: 0, gradient: { to: "background", toAlpha: 0 } }, { ...fade, y: height - deep, gradient: { to: "background", toAlpha: 0, angle: 0 } });
  }

  private place(x: number, y: number): [number, number] {
    const { x: ox, y: oy, scale, turn } = this.frame;
    if (turn === 0) return [ox + x * scale, oy + y * scale];
    const [cos, sin] = [Math.cos(turn) * scale, Math.sin(turn) * scale];
    return [ox + x * cos - y * sin, oy + x * sin + y * cos];
  }

  /** Looks at a point from nearer or further away. Everything drawn after this moves with it. */
  camera(x: number, y: number, zoom = 1, turn = 0): void {
    const { frame } = this;
    this.frame = { ...frame, scale: frame.scale * zoom, turn: frame.turn + turn };
    const [ax, ay] = this.place(x, y);
    this.frame.x += frame.x - ax;
    this.frame.y += frame.y - ay;
  }

  /** Draws a part of the scene in its own place. */
  group(at: { x?: number; y?: number; scale?: number; turn?: number; a?: number }, draw: () => void): void {
    const { frame } = this;
    const alpha = frame.alpha * clamp(at.a ?? 1, 0, 1);
    const scale = frame.scale * (at.scale ?? 1);
    if (alpha <= 0.01 || scale <= 0.001) return;
    const [x, y] = this.place(at.x ?? 0, at.y ?? 0);
    this.frames.push(frame);
    this.frame = { x, y, scale, turn: frame.turn + (at.turn ?? 0), alpha };
    draw();
    this.frame = this.frames.pop()!;
  }

  private alpha(a = 1): number {
    return this.frame.alpha * clamp(a, 0, 1);
  }

  box(x: number, y: number, w: number, h: number, look: BoxLook = {}): void {
    const alpha = this.alpha(look.a);
    if (alpha <= 0.01 || w <= 0.2 || h <= 0.2) return;
    const { scale, turn } = this.frame;
    const r = Math.min(look.r ?? 0, w / 2, h / 2);
    if (Math.abs(turn) > 0.002) return this.turnedBox(x, y, w, h, r, look);
    const [left, top] = this.place(x - w / 2, y - h / 2);
    this.shapes.push({
      box: true,
      x: left,
      y: top,
      width: w * scale,
      height: h * scale,
      radius: r * scale,
      color: look.fill ?? C.panel,
      alpha,
      ...(look.toAlpha !== undefined || look.to !== undefined
        ? { gradient: { to: look.to ?? look.fill ?? C.panel, toAlpha: look.toAlpha ?? 1, angle: look.angle ?? 180 } }
        : {}),
      ...(look.edge !== undefined ? { border: look.edge, borderWidth: (look.edgeWidth ?? 1.5) * scale } : {}),
    });
  }

  private turnedBox(x: number, y: number, w: number, h: number, r: number, look: BoxLook): void {
    const points: number[] = [];
    const corners = [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]] as const;
    const steps = r > 1 ? 4 : 0;
    for (const [sx, sy, from] of corners) {
      for (let i = 0; i <= steps; i++) {
        const angle = ((from + (steps ? (i / steps) * 90 : 45)) * Math.PI) / 180;
        points.push(x + sx * (w / 2 - r) + Math.cos(angle) * r, y + sy * (h / 2 - r) + Math.sin(angle) * r);
      }
    }
    this.shape(points, look.fill ?? C.panel, look.a, look.edge, look.edgeWidth ?? (look.edge === undefined ? 0 : 1.5));
  }

  /** A filled outline. */
  shape(points: readonly number[], fill: number, a = 1, edge?: number, edgeWidth = 1.5): void {
    const alpha = this.alpha(a);
    if (alpha <= 0.01 || points.length < 6) return;
    const placed = this.placed(points);
    placed.push(placed[0]!, placed[1]!);
    this.shapes.push({ points: placed, fill, color: edge ?? fill, stroke: edge === undefined ? 0 : edgeWidth * this.frame.scale, alpha });
  }

  private placed(points: readonly number[]): number[] {
    const placed: number[] = [];
    for (let i = 0; i + 1 < points.length; i += 2) placed.push(...this.place(points[i]!, points[i + 1]!));
    return placed;
  }

  /** A line through points. With `until`, only its first part, so that it can grow. */
  line(points: readonly number[], color: number, width = 2, a = 1, until = 1): void {
    const alpha = this.alpha(a);
    if (alpha <= 0.01 || until <= 0.001 || points.length < 4) return;
    this.shapes.push({ points: this.placed(until >= 1 ? points : firstPart(points, until)), color, stroke: width * this.frame.scale, alpha });
  }

  dot(x: number, y: number, r: number, color: number, a = 1): void {
    const alpha = this.alpha(a);
    if (alpha <= 0.01 || r <= 0.1) return;
    const [cx, cy] = this.place(x, y);
    this.shapes.push({ circle: true, x: cx, y: cy, radius: r * this.frame.scale, color, alpha });
  }

  ring(x: number, y: number, r: number, color: number, width = 2, a = 1, from = 0, until = 1): void {
    if (r <= 0.5 || until <= from) return;
    const steps = Math.max(3, Math.ceil(56 * (until - from)));
    const points: number[] = [];
    for (let i = 0; i <= steps; i++) {
      const angle = (from + ((until - from) * i) / steps) * Math.PI * 2 - Math.PI / 2;
      points.push(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
    }
    this.line(points, color, width, a);
  }

  /** Light that fades away from its middle. */
  glow(x: number, y: number, r: number, color: number, a = 0.3): void {
    const alpha = this.alpha(a);
    if (alpha <= 0.004 || r <= 1) return;
    const [cx, cy] = this.place(x, y);
    this.shapes.push({ circle: true, x: cx, y: cy, radius: r * this.frame.scale, color, gradient: { to: color, toAlpha: 0, radial: true }, alpha });
  }

  oval(x: number, y: number, rx: number, ry: number, color: number, a = 1, turn = 0): void {
    const points: number[] = [];
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const steps = Math.max(rx, ry) * this.frame.scale > 20 ? 56 : 24;
    for (let i = 0; i < steps; i++) {
      const angle = (i / steps) * Math.PI * 2;
      const [px, py] = [Math.cos(angle) * rx, Math.sin(angle) * ry];
      points.push(x + px * cos - py * sin, y + px * sin + py * cos);
    }
    this.shape(points, color, a);
  }

  /** Words in the nearest size there is. Too small to read, they are left out. */
  text(x: number, y: number, text: string, look: TextLook = {}): void {
    const alpha = this.alpha(look.a);
    const px = (look.size ?? 14) * this.frame.scale;
    if (alpha <= 0.02 || px < 9 || Math.abs(this.frame.turn) > 0.03) return;
    const [size, height] = SIZES.reduce((best, one) => (Math.abs(one[1] - px) < Math.abs(best[1] - px) ? one : best));
    const [cx, cy] = this.place(x, y);
    this.shapes.push({
      x: cx,
      y: cy - height * 0.6,
      text,
      size,
      color: look.color ?? C.ink,
      align: look.align ?? "center",
      alpha,
      ...(look.bold && { bold: true }),
      ...(look.mono && { mono: true }),
    });
  }

  /** A large number, drawn with lines, because text has no size like this. */
  number(x: number, y: number, text: string, height: number, color: number, width = height * 0.13, a = 1): void {
    const wide = height * 0.56;
    const step = wide + height * 0.24;
    let left = x - (text.length * step - height * 0.24) / 2;
    for (const letter of text) {
      for (const stroke of DIGITS[letter] ?? []) {
        this.line(stroke.map((n, i) => (i % 2 === 0 ? left + n * wide : y + (n - 0.5) * height)), color, width, a);
      }
      left += step;
    }
  }
}

function firstPart(points: readonly number[], until: number): number[] {
  let total = 0;
  for (let i = 2; i + 1 < points.length; i += 2) total += Math.hypot(points[i]! - points[i - 2]!, points[i + 1]! - points[i - 1]!);
  let left = total * clamp(until, 0, 1);
  const part = [points[0]!, points[1]!];
  for (let i = 2; i + 1 < points.length; i += 2) {
    const [ax, ay, bx, by] = [points[i - 2]!, points[i - 1]!, points[i]!, points[i + 1]!];
    const length = Math.hypot(bx - ax, by - ay);
    if (length >= left) {
      const u = length > 0 ? left / length : 0;
      part.push(ax + (bx - ax) * u, ay + (by - ay) * u);
      break;
    }
    part.push(bx, by);
    left -= length;
  }
  return part;
}
