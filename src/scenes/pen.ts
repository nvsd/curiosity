import type { Drawing } from "doomed";
import { INK, type Size, SIZES } from "../exhibit-ink";

/** The color of the page, for things that hide what is behind them. */
export const PAGE = 0x050506;
/** Cards and windows on the page, their edges, and buttons on them. */
export const PANEL = 0x0e1013;
export const CARD = 0x1b1e23;
export const EDGE = 0x596070;
export const BUTTON = 0x22262d;

export interface Look {
  color?: number;
  alpha?: number;
}
export interface BoxLook extends Look {
  radius?: number;
  border?: number;
  borderWidth?: number;
  shadow?: "sm" | "md" | "lg";
}
export interface TextLook extends Look {
  /** Height of the letters in units. The nearest size that the app has is used. */
  size?: number;
  align?: "start" | "center" | "end";
  bold?: boolean;
}
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The largest text of the app that isn't larger than this. */
export const sizeFor = (pixels: number): Size => SIZES.find(({ glyph }) => glyph <= pixels * 1.07) ?? SIZES[SIZES.length - 1]!;

/** A box with round corners as a polygon, because a box can't turn. */
function corners({ x, y, width, height }: Rect, radius: number): [number, number][] {
  const r = Math.min(radius, width / 2, height / 2);
  const centers = [[x + width - r, y + r], [x + width - r, y + height - r], [x + r, y + height - r], [x + r, y + r]] as const;
  return centers.flatMap(([cx, cy], i) =>
    [0, 1, 2, 3].map((step): [number, number] => {
      const angle = (i - 1 + step / 3) * (Math.PI / 2);
      return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
    }),
  );
}

/**
 * Draws in units around a point, so that one scene fits any window. 480 by 400 units always fit on the stage.
 * All positions of text are at the middle of its height.
 */
export class Pen {
  constructor(
    readonly shapes: Drawing[],
    /** Where 0, 0 is, in pixels. */
    readonly cx: number,
    readonly cy: number,
    /** How many pixels a unit is. */
    readonly k: number,
    readonly alpha = 1,
    /** How far everything is turned, in radians. */
    readonly turn = 0,
    /** Pixels in a unit for text, which keeps its size while things around it grow a little. */
    readonly textK = k,
  ) {}

  /** A pen for something that moves, grows, turns or fades as one. */
  part(x: number, y: number, { scale = 1, alpha = 1, turn = 0, textScale = 1 }: { scale?: number; alpha?: number; turn?: number; textScale?: number } = {}): Pen {
    const [cx, cy] = this.point(x, y);
    return new Pen(this.shapes, cx, cy, this.k * scale, this.alpha * alpha, this.turn + turn, this.textK * textScale);
  }

  /** A place in pixels. */
  point(x: number, y: number): [number, number] {
    if (this.turn === 0) return [this.cx + x * this.k, this.cy + y * this.k];
    const [cos, sin] = [Math.cos(this.turn), Math.sin(this.turn)];
    return [this.cx + (x * cos - y * sin) * this.k, this.cy + (x * sin + y * cos) * this.k];
  }

  size(units: number): Size {
    return sizeFor(units * this.textK);
  }

  /** How wide a number of characters is, in units. */
  widthOf(characters: number, units: number): number {
    return (characters * this.size(units).advance) / this.k;
  }

  /** The height of a line, in units. */
  lineOf(units: number): number {
    return this.size(units).line / this.k;
  }

  box(rect: Rect, { color = INK.idle, alpha = 1, radius = 0, border, borderWidth = 1.5, shadow }: BoxLook = {}): void {
    const seen = alpha * this.alpha;
    if (seen < 0.01 || rect.width <= 0 || rect.height <= 0) return;
    if (this.turn !== 0) {
      const points = corners(rect, radius).flatMap(([x, y]) => this.point(x, y));
      if (shadow) this.shapes.push({ points: points.map((at, i) => at + (i % 2 ? 10 : 0)), stroke: 14, color: 0x000000, fill: 0x000000, alpha: 0.18 * seen });
      this.shapes.push({ points: [...points, points[0]!, points[1]!], stroke: border === undefined ? 0 : borderWidth, color: border ?? color, fill: color, alpha: seen });
      return;
    }
    const [x, y] = this.point(rect.x, rect.y);
    this.shapes.push({
      box: true, x, y, width: rect.width * this.k, height: rect.height * this.k, radius: radius * this.k, color, alpha: seen,
      ...(border !== undefined && { border, borderWidth }),
      ...(shadow && { shadow }),
    });
  }

  circle(x: number, y: number, radius: number, { color = INK.text, alpha = 1, border, borderWidth = 1.5 }: BoxLook = {}): void {
    const seen = alpha * this.alpha;
    if (seen < 0.01 || radius <= 0) return;
    const [cx, cy] = this.point(x, y);
    this.shapes.push({ circle: true, x: cx, y: cy, radius: radius * this.k, color, alpha: seen, ...(border !== undefined && { border, borderWidth }) });
  }

  /** A line through points, or a filled shape. */
  line(points: readonly number[], { color = INK.text, alpha = 1, width = 1.5, fill }: Look & { width?: number; fill?: number } = {}): void {
    const seen = alpha * this.alpha;
    if (seen < 0.01 || points.length < 4) return;
    const placed: number[] = [];
    for (let i = 0; i + 1 < points.length; i += 2) placed.push(...this.point(points[i]!, points[i + 1]!));
    this.shapes.push({ points: placed, stroke: width, color, alpha: seen, ...(fill !== undefined && { fill }) });
  }

  /** The first part of a line, for one that draws itself. */
  trace(points: readonly number[], p: number, look?: Look & { width?: number }): void {
    if (p <= 0) return;
    const lengths: number[] = [];
    for (let i = 2; i + 1 < points.length; i += 2) lengths.push(Math.hypot(points[i]! - points[i - 2]!, points[i + 1]! - points[i - 1]!));
    let left = lengths.reduce((sum, length) => sum + length, 0) * Math.min(1, p);
    const drawn = [points[0]!, points[1]!];
    for (const [i, length] of lengths.entries()) {
      if (left <= 0) break;
      const part = Math.min(1, left / Math.max(length, 0.001));
      const [x, y] = [points[i * 2]!, points[i * 2 + 1]!];
      drawn.push(x + (points[i * 2 + 2]! - x) * part, y + (points[i * 2 + 3]! - y) * part);
      left -= length;
    }
    this.line(drawn, look);
  }

  text(text: string, x: number, y: number, { size = 16, color = INK.text, alpha = 1, align = "start", bold }: TextLook = {}): void {
    const seen = alpha * this.alpha;
    if (seen < 0.02 || !text.trim()) return;
    const used = this.size(size);
    const start = align === "center" ? -text.length / 2 : align === "end" ? -text.length : 0;
    const add = (piece: string, column: number) => {
      const [px, py] = this.point(x + ((start + column) * used.advance) / this.k, y);
      this.shapes.push({ x: px, y: py - used.glyph * 0.62, text: piece, size: used.size, mono: true, color, alpha: seen, ...(bold && { bold }) });
    };
    if (this.turn === 0) add(text.trimEnd(), 0);
    else for (const [column, letter] of [...text].entries()) if (letter !== " ") add(letter, column);
  }

  picture(image: string, { x, y, width, height }: Rect, { alpha = 1, radius = 0 }: { alpha?: number; radius?: number } = {}): void {
    const [px, py] = this.point(x, y);
    this.shapes.push({ image, x: px, y: py, width: width * this.k, height: height * this.k, radius: radius * this.k, alpha: alpha * this.alpha });
  }

  /** Hides everything that is drawn so far outside of a box. */
  frame({ x, y, width, height }: Rect, room: { width: number; height: number }, color = PAGE): void {
    const [left, top] = this.point(x, y);
    const [right, bottom] = this.point(x + width, y + height);
    const hide = (hx: number, hy: number, w: number, h: number) => {
      if (w > 0 && h > 0) this.shapes.push({ box: true, x: hx, y: hy, width: w, height: h, color });
    };
    hide(0, 0, room.width, top);
    hide(0, bottom, room.width, room.height - bottom);
    hide(0, top, left, bottom - top);
    hide(right, top, room.width - right, bottom - top);
  }
}
