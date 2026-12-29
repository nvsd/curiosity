import { clamp, type Drawing, ease, lerp } from "doomed";
import { type CastState, type Exhibit, type Frame, piecesOf, type Tone } from "./exhibit";

const INK = { text: 0xe8e8e3, string: 0x7ab8ff, number: 0xc9a2ff, comment: 0x6f737c, good: 0x4ade80, bad: 0xff6b5e, note: 0xffd166, idle: 0x3a3e47 } as const;
const TONE: Record<Tone, number> = { good: INK.good, bad: INK.bad, note: INK.note };
const CAST: Record<CastState, number> = { idle: INK.idle, working: INK.string, done: INK.good, failed: INK.bad };

const CHANGE_MS = 340;
/** Words that aren't kept go one after the other. */
const FADE_MS = 260;
const FADE_ALL_MS = 900;
/** Kept pieces slide sideways to their place first, and then rise onto one line, so they never cross. */
const SLIDE_MS = 520;
const RISE_MS = 460;
const FLASH_MS = 1100;
const DIM = 0.3;
/** Width of a monospace character, and height of a line, for each font size. */
const SIZES = [
  { size: "xl", advance: 28 * 0.602, line: 46, glyph: 28 },
  { size: "lg", advance: 20 * 0.602, line: 34, glyph: 20 },
  { size: "md", advance: 16 * 0.602, line: 28, glyph: 16 },
  { size: "sm", advance: 14 * 0.602, line: 24, glyph: 14 },
  { size: "xs", advance: 12 * 0.602, line: 21, glyph: 12 },
] as const;
const TILE = 52;
const CAST_HEIGHT = 128;

/** A color for each character: strings, numbers and comments look different, and nothing else does. */
export function inksOf(text: string): number[] {
  const inks = new Array<number>(text.length).fill(INK.text);
  for (const match of text.matchAll(/"[^"]*"|\/\/.*$|[£$]?\b\d[\d.,]*%?/g)) {
    const ink = match[0].startsWith('"') ? INK.string : match[0].startsWith("//") ? INK.comment : INK.number;
    inks.fill(ink, match.index, match.index + match[0].length);
  }
  return inks;
}

/** How much two texts share at their start and at their end, so that only what differs has to move. */
export function sharedEnds(before: string, after: string): { head: number; tail: number } {
  const most = Math.min(before.length, after.length);
  let head = 0;
  while (head < most && before[head] === after[head]) head++;
  let tail = 0;
  while (tail < most - head && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail++;
  return { head, tail };
}

type Size = (typeof SIZES)[number];

function drawText(shapes: Drawing[], text: string, from: number, to: number, x: number, y: number, alpha: number, { size, advance }: Size): void {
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

/** Draws a member of the cast: it waits, runs, succeeds or fails. */
function drawTile(shapes: Drawing[], x: number, y: number, name: string, state: CastState, sinceMs: number, atMs: number): void {
  const color = CAST[state];
  const shake = state === "failed" && sinceMs < 420 ? Math.sin(sinceMs / 22) * 5 * (1 - sinceMs / 420) : 0;
  const pop = state === "done" ? 1 + 0.12 * Math.sin(clamp(sinceMs / 260, 0, 1) * Math.PI) : 1;
  const side = TILE * pop;
  const left = x + shake - side / 2;
  const cx = x + shake;
  const cy = y + TILE / 2;
  shapes.push({ box: true, x: left, y: cy - side / 2, width: side, height: side, radius: 3, color, border: color, borderWidth: 1.5, alpha: state === "idle" ? 0.35 : 0.9 });
  if (state === "working") {
    const run = (atMs / 900) % 1;
    for (let i = 0; i < 3; i++) shapes.push({ circle: true, x: cx - 12 + i * 12, y: cy - 4 * Math.max(0, Math.sin((run - i * 0.14) * Math.PI * 2)), radius: 3, color: 0x000000 });
  } else if (state === "done") {
    shapes.push({ points: [cx - 10, cy + 1, cx - 3, cy + 8, cx + 11, cy - 8], stroke: 3.5, color: 0x000000 });
  } else if (state === "failed") {
    shapes.push({ points: [cx - 9, cy - 9, cx + 9, cy + 9], stroke: 3.5, color: 0x000000 }, { points: [cx + 9, cy - 9, cx - 9, cy + 9], stroke: 3.5, color: 0x000000 });
  }
  shapes.push({ x, y: y + TILE + 12, text: name, size: "sm", mono: true, align: "center", color: INK.text, alpha: state === "idle" ? 0.5 : 1 });
}

/** Draws a line that keeps only some pieces. The other words fade out in reading order. */
function drawKept(shapes: Drawing[], text: string, pieces: readonly string[], x: number, y: number, alpha: number, size: Size, sinceMs: number, order: number): void {
  const kept = piecesOf(text, pieces);
  for (const { from, to } of kept) drawText(shapes, text, from, to, x + from * size.advance, y, alpha, size);
  for (const { 0: word, index } of text.matchAll(/\S+/g)) {
    if (kept.some(({ from, to }) => index >= from && index < to)) continue;
    const startMs = (order + index / Math.max(1, text.length)) * (FADE_ALL_MS - FADE_MS);
    drawText(shapes, text, index, index + word.length, x + index * size.advance, y, alpha * (1 - clamp((sinceMs - startMs) / FADE_MS, 0, 1)), size);
  }
}

/** The line that a mark is on. When more than one has its text, it is the one in focus. */
function lineOfMark({ lines }: Exhibit, frame: Frame): string | undefined {
  const { mark, focus } = frame;
  if (!mark) return undefined;
  const matches = lines.map(({ id }) => id).filter((id) => frame.lines[id]?.includes(mark.text));
  return matches.find((id) => focus.includes(id)) ?? matches[0];
}

/** Draws the exhibit at a time in its narration. The same time always gives the same picture. */
export function drawExhibit(exhibit: Exhibit, frames: readonly Frame[], width: number, height: number, atMs: number): Drawing[] {
  const shapes: Drawing[] = [];
  const now = Math.max(0, frames.findLastIndex((frame) => atMs >= frame.atMs));
  const after = frames[now]!;
  const before = frames[now - 1] ?? after;
  const sinceMs = atMs - after.atMs;
  const p = before === after ? 1 : ease(clamp(after.join ? (sinceMs - SLIDE_MS) / RISE_MS : sinceMs / CHANGE_MS, 0, 1), "inOut");

  // The widest and the tallest state decide the size, so nothing jumps when a line grows.
  const longest = Math.max(1, ...frames.flatMap(({ lines }) => Object.values(lines).map((text) => text?.length ?? 0)));
  const most = Math.max(...frames.map(({ lines }) => Object.values(lines).filter((text) => text !== null).length));
  const castHeight = exhibit.cast?.length ? CAST_HEIGHT : 0;
  const fits = ({ advance, line }: Size) => longest * advance <= width - 48 && most * line + castHeight <= height - 24;
  const size = SIZES.find(fits) ?? SIZES[SIZES.length - 1]!;

  const shownIn = ({ lines }: Frame, id: string) => (lines[id] === null ? 0 : 1);
  const rows = exhibit.lines.map(({ id }) => lerp(shownIn(before, id), shownIn(after, id), p));
  const left = (width - longest * size.advance) / 2;
  let y = (height - castHeight - rows.reduce((sum, row) => sum + row * size.line, 0)) / 2;

  if (exhibit.cast?.length) {
    const gap = Math.min(150, (width - 48) / exhibit.cast.length);
    exhibit.cast.forEach(({ id, name }, i) => {
      const state = after.cast[id]!;
      let began = now;
      while (began > 0 && frames[began - 1]!.cast[id] === state) began--;
      drawTile(shapes, width / 2 + (i - (exhibit.cast!.length - 1) / 2) * gap, y, name, state, atMs - frames[began]!.atMs, atMs);
    });
    y += castHeight;
  }

  const marked = lineOfMark(exhibit, after);
  const keptIds = exhibit.lines.map(({ id }) => id).filter((id) => after.kept[id]);
  // While pieces move together, their old lines aren't drawn: each piece goes from where it was to its place on the new line.
  const joining = after.join !== undefined && sinceMs < SLIDE_MS + RISE_MS;
  if (joining) {
    const topsIn = (frame: Frame) => {
      const count = exhibit.lines.filter(({ id }) => shownIn(frame, id)).length;
      let top = (height - castHeight - count * size.line) / 2 + castHeight;
      return Object.fromEntries(exhibit.lines.map(({ id }) => [id, (top += shownIn(frame, id) * size.line) - shownIn(frame, id) * size.line]));
    };
    const was = topsIn(before);
    const is = topsIn(after)[after.join!]!;
    const slid = ease(clamp(sinceMs / SLIDE_MS, 0, 1), "inOut");
    let column = 0;
    for (const { id } of exhibit.lines) {
      const text = before.lines[id] ?? "";
      for (const { from, to } of piecesOf(text, before.kept[id] ?? [])) {
        drawText(shapes, text, from, to, left + lerp(from, column, slid) * size.advance, lerp(was[id]!, is, p), 1, size);
        column += to - from + 1;
      }
    }
  }
  exhibit.lines.forEach(({ id }, i) => {
    const row = rows[i]!;
    if (row <= 0) return;
    const old = before.lines[id] ?? null;
    const text = after.lines[id] ?? null;
    const light = (frame: Frame) => (frame.focus.length === 0 || frame.focus.includes(id) ? 1 : DIM);
    const alpha = row * lerp(light(before), light(after), p);
    const top = y;
    y += row * size.line;
    if (joining && (id === after.join || before.kept[id])) return;
    if (after.kept[id] && text !== null) {
      const isNew = !before.kept[id];
      if (after.mark && id === marked) drawMark(shapes, text, after.mark, left, top, size, p);
      drawKept(shapes, text, after.kept[id], left, top, alpha, size, isNew ? sinceMs : FADE_ALL_MS, keptIds.indexOf(id) / keptIds.length);
      return;
    }

    if (text === null || old === null || old === text) {
      const isNew = old === null && text !== null;
      if (isNew && text && light(after) === 1 && sinceMs < FLASH_MS) flash(shapes, left, top, text.length, size, sinceMs, row);
      const whole = text ?? old ?? "";
      if (after.mark && id === marked) drawMark(shapes, whole, after.mark, left, top, size, p);
      drawText(shapes, whole, 0, whole.length, left, top, alpha, size);
      return;
    }
    const { head, tail } = sharedEnds(old, text);
    const oldEnd = old.length - tail;
    const newEnd = text.length - tail;
    if (sinceMs < FLASH_MS && newEnd > head) flash(shapes, left + head * size.advance, top, newEnd - head, size, sinceMs, 1);
    if (after.mark && id === marked) drawMark(shapes, text, after.mark, left, top, size, p);
    drawText(shapes, text, 0, head, left, top, alpha, size);
    drawText(shapes, old, head, oldEnd, left + head * size.advance, top, alpha * clamp(1 - p * 2, 0, 1), size);
    drawText(shapes, text, head, newEnd, left + head * size.advance, top, alpha * clamp(p * 2 - 1, 0, 1), size);
    drawText(shapes, text, newEnd, text.length, left + lerp(oldEnd, newEnd, p) * size.advance, top, alpha, size);
  });
  return shapes;
}

/** Shows for a moment where the text changed. */
function flash(shapes: Drawing[], x: number, y: number, length: number, { advance, glyph }: Size, sinceMs: number, alpha: number): void {
  const fade = 1 - clamp(sinceMs / FLASH_MS, 0, 1);
  shapes.push({ box: true, x: x - 4, y: y - 3, width: length * advance + 8, height: glyph + 10, radius: 3, color: INK.text, alpha: 0.16 * fade * alpha });
}

function drawMark(shapes: Drawing[], text: string, mark: NonNullable<Frame["mark"]>, left: number, y: number, { advance, glyph }: Size, p: number): void {
  const at = text.indexOf(mark.text);
  const color = TONE[mark.tone];
  shapes.push({ box: true, x: left + at * advance - 5, y: y - 4, width: (mark.text.length * advance + 10) * p, height: glyph + 12, radius: 3, color, alpha: 0.24 });
  shapes.push({ box: true, x: left + at * advance - 5, y: y + glyph + 7, width: (mark.text.length * advance + 10) * p, height: 2, color, alpha: 1 });
}
