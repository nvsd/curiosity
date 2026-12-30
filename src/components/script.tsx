import { Canvas, clamp, type Drawing, ease, Stack } from "doomed";
import { PAPER } from "../course";
import type { WordsLook } from "../scenes/scene";
import { type PlacedWord, placeWords, type TimedWord } from "../subtitles";

const AHEAD = 0x858992;
/** How long the text takes to move on to the next paragraph, and how early it starts. */
const MOVE = { ms: 700, early: 320 };

export interface ScriptProps {
  key?: string;
  words: readonly TimedWord[];
  atMs: number;
  width: number;
  height: number;
  /** Room on both sides of the words. */
  side: number;
  color: number;
  isStill: boolean;
  /** What a scene does to the words. */
  look?: WordsLook | undefined;
}

interface Paragraph {
  index: number;
  placed: PlacedWord[];
  /** From the top of the text to the top and the middle of this paragraph. */
  top: number;
  middle: number;
  start: number;
}

const styleOf = (width: number, height: number) =>
  width > 640 && height > 760 ? { size: "lg", advance: 20 * 0.602, line: 37, gap: 32 } as const : width < 420 ? { size: "sm", advance: 14 * 0.602, line: 25, gap: 20 } as const : { size: "md", advance: 16 * 0.602, line: 30, gap: 27 } as const;

/** Everything the narrator says in this part. It moves with the voice, and fades at the top and the bottom. */
export function Script({ words, atMs, width, height, side, color, isStill, look }: ScriptProps) {
  const style = styleOf(width, height);
  const columns = Math.max(8, Math.min(58, Math.floor((width - 2 * side) / style.advance)));
  let top = 0;
  const paragraphs: Paragraph[] = [...Map.groupBy(words, ({ paragraph }) => paragraph)].map(([index, spoken]) => {
    const placed = placeWords(spoken, columns);
    const high = (placed.at(-1)!.line + 1) * style.line;
    const paragraph = { index, placed, top, middle: top + high / 2, start: spoken[0]!.start };
    top += high + style.gap;
    return paragraph;
  });
  const all = top - style.gap;

  // Short texts stay in the middle. Others move so that what is said now is a bit above it.
  const from = (at: number): number => (all < height * 0.62 ? (height - all) / 2 : height * 0.46 - paragraphs[at]!.middle);
  const now = Math.max(0, paragraphs.findLastIndex(({ start }) => atMs >= start - MOVE.early));
  const far = now === 0 ? 1 : ease(clamp((atMs - paragraphs[now]!.start + MOVE.early) / MOVE.ms, 0, 1), "inOut");
  const y0 = paragraphs.length === 0 ? 0 : from(Math.max(0, now - 1)) + (from(now) - from(Math.max(0, now - 1))) * (isStill ? 1 : far);

  const out = words.length * (look?.out ?? 0);
  const fade = Math.min(110, height * 0.2);
  const shapes: Drawing[] = [];
  for (const { index, placed, top: at } of paragraphs) {
    const x = side + clamp(look?.shift?.(index) ?? 0, -side, side);
    for (const [i, { word, column, line }] of placed.entries()) {
      const y = y0 + at + line * style.line;
      const alpha = clamp(Math.min(y + 6, height - y - style.line) / fade, 0, 1);
      if (alpha <= 0.01 || word.index < out) continue;
      const next = placed[i + 1]?.word;
      const isNow = atMs >= word.start && atMs <= word.end + 80 && !(next && atMs >= next.start);
      shapes.push({ x: x + column * style.advance, y, text: word.display, size: style.size, mono: true, color: atMs < word.start ? AHEAD : isNow ? color : PAPER, alpha, bold: word.strong });
    }
  }
  const said = paragraphs.map(({ placed }) => placed.map(({ word }) => word.display).join(" ")).join("\n");
  return (
    <Stack a11y={{ role: "group", label: `Transcript. ${said}` }}>
      <Canvas plain label={out >= words.length ? "" : said} width={width} height={height} shapes={shapes} />
    </Stack>
  );
}
