import type { Drawing } from "doomed";

export const INK = { text: 0xe8e8e3, string: 0x7ab8ff, number: 0xc9a2ff, comment: 0x6f737c, good: 0x4ade80, bad: 0xff6b5e, note: 0xffd166, idle: 0x3a3e47 } as const;

/** Width of a monospace character, and height of a line, for each font size. */
export const SIZES = [
  { size: "xl", advance: 28 * 0.602, line: 46, glyph: 28 },
  { size: "lg", advance: 20 * 0.602, line: 34, glyph: 20 },
  { size: "md", advance: 16 * 0.602, line: 28, glyph: 16 },
  { size: "sm", advance: 14 * 0.602, line: 24, glyph: 14 },
  { size: "xs", advance: 12 * 0.602, line: 21, glyph: 12 },
] as const;

export type Size = (typeof SIZES)[number];

/** A color for each character: strings, numbers and comments look different, and nothing else does. */
export function inksOf(text: string): number[] {
  const inks = new Array<number>(text.length).fill(INK.text);
  for (const match of text.matchAll(/"[^"]*"|\/\/.*$|[£$]?\b\d[\d.,]*%?/g)) {
    const ink = match[0].startsWith('"') ? INK.string : match[0].startsWith("//") ? INK.comment : INK.number;
    inks.fill(ink, match.index, match.index + match[0].length);
  }
  return inks;
}

export function drawText(shapes: Drawing[], text: string, from: number, to: number, x: number, y: number, alpha: number, { size, advance }: Size): void {
  if (alpha < 0.02) return;
  const inks = inksOf(text);
  for (let start = from; start < to; ) {
    let end = start + 1;
    while (end < to && inks[end] === inks[start]) end++;
    const run = text.slice(start, end);
    const indent = run.length - run.trimStart().length;
    if (run.trim()) shapes.push({ x: x + (start - from + indent) * advance, y, text: run.trim(), size, mono: true, color: inks[start]!, alpha });
    start = end;
  }
}
