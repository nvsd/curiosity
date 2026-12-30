import { INK } from "../exhibit-ink";
import type { Pen, Rect } from "./pen";

export interface Mark {
  phrase: string;
  color: number;
  /** How much of it is there, from 0 to 1. */
  p: number;
  /** Only the line under the words. */
  isLine?: boolean;
  /** Where to look for the phrase from, when it is there more than once. */
  after?: number;
}

export interface Placed {
  text: string;
  /** Where the word starts in the whole text. */
  index: number;
  line: number;
  column: number;
}

/** Puts words on lines of a number of characters. */
export function flow(text: string, columns: number): Placed[] {
  const placed: Placed[] = [];
  let line = 0;
  let column = 0;
  let from = 0;
  for (const { 0: word, index } of text.matchAll(/\S+/g)) {
    if (text.slice(from, index).includes("\n")) [line, column] = [line + 1, 0];
    else if (column > 0 && column + word.length > columns) [line, column] = [line + 1, 0];
    placed.push({ text: word, index, line, column });
    column += word.length + 1;
    from = index + word.length;
  }
  return placed;
}

export interface PassageLook {
  x: number;
  /** The top of the first line. */
  y: number;
  width: number;
  size?: number;
  color?: number;
  alpha?: number;
  marks?: readonly Mark[];
  /** Words that aren't in one of the marked phrases are this visible. */
  rest?: number;
  align?: "start" | "center";
  lineHeight?: number;
  /** Only this many characters are there yet. They are where they will be when all are. */
  shown?: number;
}

export interface Passage {
  height: number;
  width: number;
  /** Where a phrase is: one box for each line it is on. */
  find: (phrase: string, after?: number) => Rect[];
}

/** Draws a text on as many lines as it needs, with marks behind its words. */
export function passage(pen: Pen, text: string, look: PassageLook): Passage {
  const { x, y, width, size = 16, color = INK.text, alpha = 1, marks = [], rest = 1, align = "start", shown = text.length } = look;
  const { advance, glyph } = pen.size(size);
  const line = look.lineHeight ?? (glyph * 1.55) / pen.k;
  const step = advance / pen.k;
  const words = flow(text, Math.max(8, Math.floor(width / step)));
  const count = (words.at(-1)?.line ?? -1) + 1;
  const lengths = Array.from({ length: count }, (_, i) => {
    const last = words.findLast((word) => word.line === i)!;
    return last.column + last.text.length;
  });
  const widest = Math.max(0, ...lengths);
  const left = (row: number) => x + (align === "center" ? (width - lengths[row]! * step) / 2 : 0);
  const middle = (row: number) => y + (row + 0.5) * line;

  const find = (phrase: string, after = 0): Rect[] => {
    const from = text.indexOf(phrase, after);
    const to = Math.min(from + phrase.length, shown);
    if (from < 0 || to <= from) return [];
    const found: Rect[] = [];
    for (let row = 0; row < count; row++) {
      const inside = words.filter((word) => word.line === row && word.index < to && word.index + word.text.length > from);
      if (inside.length === 0) continue;
      const [head, tail] = [inside[0]!, inside[inside.length - 1]!];
      const start = head.column + Math.max(0, from - head.index);
      const stop = tail.column + Math.min(tail.text.length, to - tail.index);
      found.push({ x: left(row) + start * step, y: middle(row) - line / 2, width: (stop - start) * step, height: line });
    }
    return found;
  };

  for (const { phrase, color: tone, p, isLine, after } of marks) {
    if (p <= 0) continue;
    const boxes = find(phrase, after);
    let room = boxes.reduce((sum, box) => sum + box.width, 0) * p;
    for (const box of boxes) {
      const part = Math.min(box.width, room);
      room -= part;
      if (part <= 0) continue;
      const pad = 4 / pen.k;
      if (!isLine) pen.box({ x: box.x - pad, y: box.y + line * 0.05, width: part + pad * 2, height: line * 0.86 }, { color: tone, alpha: 0.24 * alpha, radius: 2 });
      pen.box({ x: box.x - pad, y: box.y + line * 0.91, width: part + pad * 2, height: 2 / pen.k }, { color: tone, alpha });
    }
  }
  const spans = marks.map(({ phrase, p, after }) => ({ from: text.indexOf(phrase, after), to: text.indexOf(phrase, after) + phrase.length, p }));
  // Words with the same look on a line are drawn together.
  for (let i = 0; i < words.length && words[i]!.index < shown; ) {
    const lightOf = (word: Placed) => (spans.some(({ from, to, p }) => p > 0 && word.index < to && word.index + word.text.length > from) ? 1 : rest);
    const first = words[i]!;
    let last = i;
    while (words[last + 1]?.line === first.line && lightOf(words[last + 1]!) === lightOf(first)) last++;
    pen.text(words.slice(i, last + 1).map((word) => word.text).join(" ").slice(0, shown - first.index), left(first.line) + first.column * step, middle(first.line), { size, color, alpha: alpha * lightOf(first) });
    i = last + 1;
  }
  return { height: count * line, width: widest * step, find };
}

/** What Zack wrote, word for word. */
export const zack = (pen: Pen, text: string, look: PassageLook): Passage => passage(pen, `“${text}”`, { color: INK.string, ...look });
