import { clamp, type Drawing } from "doomed";

export interface Timeline {
  /** How long each part is. */
  lengths: readonly number[];
  /** The part that plays, and how much of it is over. */
  index: number;
  ratio: number;
  color: number;
}

const GAP = 4;

/** Where each part is on a line of this width. */
export function segmentsOf(lengths: readonly number[], width: number): { x: number; width: number }[] {
  const all = lengths.reduce((sum, length) => sum + length, 0) || 1;
  const room = width - GAP * (lengths.length - 1);
  let x = 0;
  return lengths.map((length) => {
    const segment = { x, width: (room * length) / all };
    x += segment.width + GAP;
    return segment;
  });
}

/** Draws the lesson as a line, with a piece for each part. `rest` fills what is still to come. */
export function drawTimeline(shapes: Drawing[], { lengths, index, ratio, color }: Timeline, at: { x: number; y: number; width: number }, { alpha = 1, height = 4, rest = 0 } = {}): void {
  segmentsOf(lengths, at.width).forEach((segment, i) => {
    const box = { box: true as const, x: at.x + segment.x, y: at.y - height / 2, width: segment.width, height };
    shapes.push({ ...box, color: 0xffffff, alpha: 0.16 * alpha });
    const full = clamp(i < index ? 1 : i === index ? ratio : rest, 0, 1);
    if (full > 0) shapes.push({ ...box, width: box.width * full, color, alpha });
  });
}

/** Which part a place on the line is in, and how far. */
export function placeOn(lengths: readonly number[], width: number, x: number): { index: number; ratio: number } {
  const segments = segmentsOf(lengths, width);
  const index = Math.max(0, segments.findLastIndex((segment) => x >= segment.x));
  const segment = segments[index];
  return { index, ratio: segment ? clamp((x - segment.x) / segment.width, 0, 1) : 0 };
}
