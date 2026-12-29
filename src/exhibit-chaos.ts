import { clamp, type Drawing, ease } from "doomed";
import type { Act } from "./exhibit";
import { drawText, INK, inksOf, type Size } from "./exhibit-ink";

/** A number from 0 to 1 that looks random, and is always the same for the same place and time. */
function chance(a: number, b: number): number {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

const GLYPHS = "{}[]()<>/|=+*#%&$?!;:01";
const SCRAMBLE_MS = 1300;
const STRIKE_MS = 180;
const DELETE_MS = 280;
const NEXT_DELETE_MS = 240;

/** The characters turn into others, more of them as time goes on, and then they drift apart. */
function drawScramble(shapes: Drawing[], text: string, row: number, x: number, y: number, alpha: number, { size, advance }: Size, sinceMs: number): void {
  const inks = inksOf(text);
  const drift = clamp((sinceMs - SCRAMBLE_MS / 2) / 4000, 0, 1);
  for (let i = 0; i < text.length; i++) {
    if (text[i] === " ") continue;
    const seed = row * 97 + i;
    const isLost = sinceMs > chance(seed, 1) * SCRAMBLE_MS;
    const tick = Math.floor(sinceMs / 130 + chance(seed, 2));
    shapes.push({
      x: x + i * advance + (chance(seed, 3) - 0.5) * 46 * drift,
      y: y + (chance(seed, 4) - 0.5) * 34 * drift,
      text: isLost ? GLYPHS[Math.floor(chance(seed, tick) * GLYPHS.length)]! : text[i]!,
      size,
      mono: true,
      color: isLost && chance(seed, 5) < 0.3 ? INK.bad : inks[i]!,
      alpha,
    });
  }
}

/** The first word is a result that can't decide, and the line shakes more and more. Each line changes at its own time. */
function drawFlip(shapes: Drawing[], text: string, row: number, x: number, y: number, alpha: number, size: Size, sinceMs: number): void {
  const [result = ""] = text.split(" ");
  const turn = Math.floor(sinceMs / 340 + chance(row, 1));
  const isBad = turn % 2 === 0;
  const shake = Math.sin(sinceMs / 40 + row * 2) * 12 * clamp(sinceMs / 1800, 0.3, 1);
  const word = isBad ? (chance(row, turn) < 0.35 ? "NaN" : "fail") : result;
  // A box behind it, because red words can't be read on a red screen.
  if (isBad) shapes.push({ box: true, x: x + shake - 4, y: y - 2, width: word.length * size.advance + 8, height: size.glyph + 8, radius: 3, color: 0x000000, alpha: alpha * 0.75 });
  shapes.push({ x: x + shake, y, text: word, size: size.size, mono: true, color: isBad ? INK.bad : INK.good, alpha });
  drawText(shapes, text, result.length, text.length, x + shake + result.length * size.advance, y, alpha, size);
}

/** A line goes through it, and then it is thrown out to the side. */
function drawDeleted(shapes: Drawing[], text: string, isCard: boolean, x: number, y: number, alpha: number, size: Size, sinceMs: number): void {
  const strike = clamp(sinceMs / STRIKE_MS, 0, 1);
  const gone = ease(clamp((sinceMs - STRIKE_MS) / DELETE_MS, 0, 1), "in");
  const left = x + gone * 120;
  const seen = alpha * (1 - gone);
  if (seen < 0.02) return;
  if (isCard) drawCard(shapes, text, left, y, seen, size, strike > 0 ? INK.bad : INK.comment);
  drawText(shapes, text, 0, text.length, left, y, seen, size);
  if (strike > 0) shapes.push({ box: true, x: left - 4, y: y + size.glyph * 0.6, width: (text.length * size.advance + 8) * strike, height: 2, color: INK.bad, alpha: seen });
}

export function drawCard(shapes: Drawing[], text: string, x: number, y: number, alpha: number, { advance, glyph, line }: Size, border: number): void {
  const height = line - 4;
  shapes.push({ box: true, x: x - 8, y: y + glyph * 0.6 - height / 2, width: text.length * advance + 16, height, radius: 3, color: 0x000000, border, borderWidth: 1, alpha: alpha * 0.8 });
}

export function drawAct(act: Act, shapes: Drawing[], text: string, isCard: boolean, row: number, order: number, x: number, y: number, alpha: number, size: Size, sinceMs: number): void {
  if (act === "scramble") drawScramble(shapes, text, row, x, y, alpha, size, sinceMs);
  else if (act === "flip") drawFlip(shapes, text, row, x, y, alpha, size, sinceMs);
  else drawDeleted(shapes, text, isCard, x, y, alpha, size, sinceMs - order * NEXT_DELETE_MS);
}

/** Bugs come in from the sides, one after the other, and crawl around. */
export function drawBugs(shapes: Drawing[], count: number, width: number, height: number, sinceMs: number, alpha: number): void {
  for (let i = 0; i < count; i++) {
    const bornMs = (i / count) * 700;
    const age = (sinceMs - bornMs) / 1000;
    if (age <= 0) continue;
    const side = i % 2 === 0 ? 1 : -1;
    const speed = 170 + chance(i, 1) * 190;
    const x = side > 0 ? -14 + age * speed : width + 14 - age * speed;
    const y = 20 + chance(i, 2) * (height - 40) + Math.sin(age * 3 + i) * 10;
    const step = Math.sin(age * 26 + i) * 2.5;
    for (const leg of [-5, 0, 5]) {
      const swing = leg === 0 ? -step : step;
      shapes.push({ points: [x + leg + swing, y - 9, x + leg, y, x + leg - swing, y + 9], stroke: 1.5, color: INK.text, alpha });
    }
    shapes.push({ box: true, x: x - 8, y: y - 5, width: 16, height: 10, radius: 5, color: 0x000000, alpha });
    shapes.push({ circle: true, x: x + side * 9, y, radius: 3.5, color: INK.text, alpha });
  }
}
