import type { CanvasColor, Drawing } from "doomed";
import data from "./glyphs.json";

/** `title` is heavy and tight, for large sizes. `note` is for the sentence below it. */
export type Face = "title" | "note";

interface Font {
  em: number;
  /** How far each letter goes, and then its areas. */
  glyphs: Record<string, [number, ...number[][]]>;
  kerns: Record<string, number>;
}
const FONTS = data as unknown as Record<Face, Font>;
/** How high the line is, and where its baseline is, as parts of the size. */
const LINE = { title: { height: 0.95, base: 0.8 }, note: { height: 1.3, base: 0.97 } };
/** How far a letter that the font doesn't have goes, as part of the size it is drawn at. */
const OTHER = { size: 28, narrow: 0.62, wide: 1.02 };

export interface Block {
  face: Face;
  size: number;
  lines: string[];
  width: number;
  height: number;
}

/** What people type gets the same apostrophes as what we wrote. */
export const typeset = (text: string): string => text.replace(/(\w)'(\w)/g, "$1’$2").replace(/\s+/g, " ").trim();

const isWide = (letter: string): boolean => letter.codePointAt(0)! > 0x2e7f;

export function widthOf(text: string, face: Face, size: number): number {
  const { em, glyphs, kerns } = FONTS[face];
  let width = 0;
  let before = "";
  for (const letter of text) {
    const glyph = glyphs[letter];
    width += glyph ? ((glyph[0] + (kerns[before + letter] ?? 0)) / em) * size : OTHER.size * (isWide(letter) ? OTHER.wide : OTHER.narrow);
    before = letter;
  }
  return width;
}

/** Puts words on lines. A word that is wider than a line is cut. */
function wrap(text: string, face: Face, size: number, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (let word of text.split(" ")) {
    const longer = line ? `${line} ${word}` : word;
    if (widthOf(longer, face, size) <= width) {
      line = longer;
      continue;
    }
    if (line) lines.push(line);
    while (widthOf(word, face, size) > width && word.length > 1) {
      let end = 1;
      while (end < word.length - 1 && widthOf(word.slice(0, end + 1), face, size) <= width) end++;
      lines.push(word.slice(0, end));
      word = word.slice(end);
    }
    line = word;
  }
  if (line) lines.push(line);
  return lines;
}

/** Titles are the same for many frames, so what was worked out for them is kept. */
function kept<Value>(make: (...from: [string, Face, number, number]) => Value): typeof make {
  const known = new Map<string, Value>();
  return (...from) => {
    const key = from.join("|");
    let value = known.get(key);
    if (value === undefined) {
      if (known.size > 400) known.clear();
      known.set(key, (value = make(...from)));
    }
    return value;
  };
}

/** Text on lines. Titles have lines of about the same length, so that no word is left alone. */
export const setBlock = kept((text, face, size, width): Block => {
  const said = typeset(text);
  let lines = wrap(said, face, size, width);
  if (face === "title" && lines.length > 1 && lines.length < 7) {
    let [low, high] = [width / lines.length / 2, width];
    for (let i = 0; i < 9; i++) {
      const middle = (low + high) / 2;
      const isEnough = wrap(said, face, size, middle).length <= lines.length && said.split(" ").every((word) => widthOf(word, face, size) <= middle);
      if (isEnough) high = middle;
      else low = middle;
    }
    lines = wrap(said, face, size, high);
  }
  return { face, size, lines, width: Math.max(0, ...lines.map((line) => widthOf(line, face, size))), height: lines.length * size * LINE[face].height };
});

/** The largest title that fits, down to a size that people can still read. */
export function fitTitle(text: string, size: number, width: number, height: number): Block {
  const words = typeset(text).split(" ");
  for (let at = size; at > 30; at *= 0.94) {
    if (words.some((word) => widthOf(word, "title", at) > width)) continue;
    const block = setBlock(text, "title", at, width);
    if (block.height <= height) return block;
  }
  return setBlock(text, "title", 30, width);
}

/** Draws one line of text with its baseline at `y`. */
function drawLine(shapes: Drawing[], text: string, face: Face, size: number, x: number, y: number, color: CanvasColor, alpha = 1): void {
  const { em, glyphs, kerns } = FONTS[face];
  const k = size / em;
  let at = x;
  let before = "";
  for (const letter of text) {
    const glyph = glyphs[letter];
    if (!glyph) {
      shapes.push({ x: at, y: y - OTHER.size, text: letter, size: "xl", bold: true, color, alpha });
      at += OTHER.size * (isWide(letter) ? OTHER.wide : OTHER.narrow);
    } else {
      at += (kerns[before + letter] ?? 0) * k;
      for (const area of glyph.slice(1) as number[][]) {
        // A Mac draws the edge too, so the edge is as good as nothing.
        shapes.push({ points: area.map((value, i) => (i % 2 ? y - value * k : at + value * k)), fill: color, color, stroke: 0.01, alpha });
      }
      at += glyph[0] * k;
    }
    before = letter;
  }
}

/** Draws a block with its top left at a place. */
export function drawBlock(shapes: Drawing[], { face, size, lines }: Block, x: number, y: number, color: CanvasColor, alpha = 1): void {
  const { height, base } = LINE[face];
  // Large letters have room on their left, which would make them look moved in.
  const from = face === "title" ? x - size * 0.055 : x;
  lines.forEach((line, i) => drawLine(shapes, line, face, size, from, y + (i * height + base) * size, color, alpha));
}

/** Draws one line that is in the middle of a height. */
export function drawLabel(shapes: Drawing[], text: string, face: Face, size: number, x: number, middle: number, color: CanvasColor, align: "start" | "end" | "center" = "start"): void {
  const width = align === "start" ? 0 : widthOf(text, face, size);
  drawLine(shapes, text, face, size, align === "end" ? x - width : align === "center" ? x - width / 2 : x, middle + size * 0.36, color);
}
