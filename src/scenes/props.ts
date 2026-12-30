import { clamp } from "doomed";
import { INK } from "../exhibit-ink";
import { type Look, PANEL, type Pen } from "./pen";

/** A number from 0 to 1 that looks random, and is always the same for the same place. */
export function chance(a: number, b = 0): number {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

/** A check mark that draws itself. `size` is about how wide it is. */
export const check = (pen: Pen, x: number, y: number, size: number, p: number, look: Look & { width?: number } = {}): void =>
  pen.trace([x - size * 0.45, y + size * 0.02, x - size * 0.12, y + size * 0.34, x + size * 0.48, y - size * 0.36], p, { color: INK.good, width: 2.5, ...look });

/** Writing that nobody can read, as bars. `seed` decides how long its words are. */
export function dashes(pen: Pen, x: number, y: number, width: number, seed: number, p = 1, { color = INK.comment, alpha = 0.8, height = 4 }: Look & { height?: number } = {}): void {
  const shown = width * clamp(p, 0, 1);
  for (let at = 0, i = 0; at < shown; i++) {
    const word = Math.min(14 + 34 * chance(seed, i), width - at);
    pen.box({ x: x + at, y: y - height / 2, width: Math.min(word, shown - at), height }, { color, alpha, radius: height / 2 });
    at += word + 7;
  }
}

/** The cursor of a text field, at the speed of a normal one. */
export const cursor = (pen: Pen, x: number, y: number, height: number, sinceMs: number, look: Look = {}): void => {
  if (sinceMs >= 0 && sinceMs % 1060 < 530) pen.box({ x, y: y - height / 2, width: 1.6, height }, { color: INK.text, ...look });
};

/** A play or a pause sign. */
export function playSign(pen: Pen, x: number, y: number, size: number, isPlaying: boolean, look: Look = {}): void {
  const { color = INK.text, alpha = 1 } = look;
  if (isPlaying) {
    pen.box({ x: x - size * 0.42, y: y - size / 2, width: size * 0.28, height: size }, { color, alpha });
    pen.box({ x: x + size * 0.14, y: y - size / 2, width: size * 0.28, height: size }, { color, alpha });
  } else {
    pen.line([x - size * 0.36, y - size / 2, x + size * 0.52, y, x - size * 0.36, y + size / 2, x - size * 0.36, y - size / 2], { color, alpha, fill: color, width: 0.5 });
  }
}

/** A place on a player's line. */
export function player(pen: Pen, { y, width, open = 1, ratio, isPlaying, press = 1 }: { y: number; width: number; open?: number; ratio: number; isPlaying: boolean; press?: number }) {
  const half = (width / 2) * open;
  if (open > 0.01) {
    pen.box({ x: -half, y: y - 17, width: half * 2, height: 34 }, { color: PANEL, radius: 8, border: INK.idle, borderWidth: 1, alpha: open });
  }
  const from = -width / 2 + 46;
  const length = width - 66;
  const seen = pen.part(0, 0, { alpha: clamp(open * 2 - 1, 0, 1) });
  playSign(seen.part(-width / 2 + 22, y, { scale: press }), 0, 0, 12, isPlaying);
  seen.box({ x: from, y: y - 1.2, width: length, height: 2.4 }, { color: INK.idle, radius: 1.2 });
  seen.box({ x: from, y: y - 1.2, width: length * ratio, height: 2.4 }, { color: INK.text, radius: 1.2 });
  seen.circle(from + length * ratio, y, 5, { color: INK.text });
  return { button: [-width / 2 + 22, y] as const, at: (r: number) => [from + length * r, y] as const };
}
