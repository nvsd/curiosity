import { clamp, type CanvasColor, type Drawing } from "doomed";
import { DIGITS } from "./digits";

/** The colors of the drawn scenes. Vermilion means one thing: the outcome that people asked for. */
export const C = {
  bg: 0x0e0f11,
  panel: 0x15171b,
  raised: 0x20232a,
  line: 0x343943,
  dim: 0x5d6472,
  soft: 0x969ca8,
  ink: 0xf2f2ed,
  outcome: 0xf0531f,
  good: 0x5fb892,
  bad: 0xe0525c,
  // The machines: a pale case, black glass and dark print.
  glass: 0x08090a,
  shadow: 0x000000,
  shellHigh: 0xe9e9e3,
  shell: 0xd3d3cb,
  shellEdge: 0xa3a39b,
  shellDeep: 0x8b8b84,
  key: 0xf6f6f1,
  print: 0x2b2d31,
  printSoft: 0x73746f,
  dial: 0x3b3e45,
  dialLow: 0x24262b,
} as const;

/** Scenes are drawn in a room of this size, with 0, 0 in its middle. */
export const ROOM = { width: 1000, height: 480 } as const;

const TEXT_PX = { xs: 12, sm: 14, md: 16, lg: 20, xl: 28 } as const;
const SIZES = Object.entries(TEXT_PX) as [keyof typeof TEXT_PX, number][];

interface Frame {
  x: number;
  y: number;
  scale: number;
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
    this.frame = { x: width / 2, y: height / 2, scale: Math.min(width / ROOM.width, height / ROOM.height), alpha: 1 };
  }

  /** Lets everything fade away at the top and the bottom, because the room has no frame. */
  finish(): void {
    const { width, height } = this;
    const deep = Math.min(44, height * 0.09);
    const fade = { box: true, x: 0, width, height: deep, color: "background" } as const;
    this.shapes.push({ ...fade, y: 0, gradient: { to: "background", toAlpha: 0 } }, { ...fade, y: height - deep, gradient: { to: "background", toAlpha: 0, angle: 0 } });
  }

  private place(x: number, y: number): [number, number] {
    const { x: ox, y: oy, scale } = this.frame;
    return [ox + x * scale, oy + y * scale];
  }

  /** Looks at a point from nearer or further away. Everything drawn after this moves with it. */
  camera(x: number, y: number, zoom = 1): void {
    const { frame } = this;
    this.frame = { ...frame, scale: frame.scale * zoom };
    const [ax, ay] = this.place(x, y);
    this.frame.x += frame.x - ax;
    this.frame.y += frame.y - ay;
  }

  /** Draws a part of the scene in its own place. */
  group(at: { x?: number; y?: number; scale?: number; a?: number }, draw: () => void): void {
    const { frame } = this;
    const alpha = frame.alpha * clamp(at.a ?? 1, 0, 1);
    const scale = frame.scale * (at.scale ?? 1);
    if (alpha <= 0.01 || scale <= 0.001) return;
    const [x, y] = this.place(at.x ?? 0, at.y ?? 0);
    this.frames.push(frame);
    this.frame = { x, y, scale, alpha };
    draw();
    this.frame = this.frames.pop()!;
  }

  private alpha(a = 1): number {
    return this.frame.alpha * clamp(a, 0, 1);
  }

  box(x: number, y: number, w: number, h: number, look: BoxLook = {}): void {
    const alpha = this.alpha(look.a);
    if (alpha <= 0.01 || w <= 0.2 || h <= 0.2) return;
    const { scale } = this.frame;
    const r = Math.min(look.r ?? 0, w / 2, h / 2);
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

  /** Words in the nearest size there is. Too small to read, they are left out. */
  text(x: number, y: number, text: string, look: TextLook = {}): void {
    const alpha = this.alpha(look.a);
    const px = (look.size ?? 14) * this.frame.scale;
    if (alpha <= 0.02 || px < 9) return;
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
  number(x: number, y: number, text: string, height: number, color: number, width = height * 0.075, a = 1): void {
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
