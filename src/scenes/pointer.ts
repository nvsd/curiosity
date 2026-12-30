import { clamp, ease } from "doomed";
import type { Shot } from "./scene";

/** A place where the narrator's pointer is at a time, in pixels. */
export interface Stop {
  /** When it gets there. A press happens now. */
  at: number;
  x: number;
  y: number;
  /** How long the way there takes. */
  ms?: number;
  press?: boolean;
  /** It holds something from the last stop until here. */
  drag?: boolean;
  /** Along a drag, how far it is at each part of the time. */
  curve?: "inOut" | "out" | "in" | "linear";
}

const ARRIVE_MS = 600;
const WAIT_MS = 150;
const PRESS_MS = 180;
const REST_MS = 500;
const FADE_MS = 400;

export interface Hand {
  x: number;
  y: number;
  alpha: number;
  scale: number;
}

/** Where the pointer is. It comes from the edge that is nearest to its first stop, unless it says otherwise. */
export function handAt(shot: Shot, stops: readonly Stop[], from?: { x: number; y: number }, restMs = REST_MS): Hand {
  const { atMs, room } = shot;
  const first = stops[0]!;
  const last = stops[stops.length - 1]!;
  const edges = [
    { x: first.x + 60, y: room.height + 30, far: room.height - first.y },
    { x: room.width + 30, y: first.y + 80, far: room.width - first.x },
  ].sort((a, b) => a.far - b.far);
  let { x, y } = from ?? edges[0]!;
  for (const [i, stop] of stops.entries()) {
    const ms = stop.ms ?? ARRIVE_MS;
    const arrives = stop.drag ? stop.at : stop.at - WAIT_MS;
    const raw = clamp((atMs - (arrives - ms)) / ms, 0, 1);
    const p = shot.isStill ? Number(raw >= 1) : ease(raw, stop.curve ?? (i === 0 ? "out" : "inOut"));
    const [dx, dy] = [stop.x - x, stop.y - y];
    const bend = stop.drag ? 0 : Math.sin(p * Math.PI) * 0.08;
    x += dx * p - dy * bend;
    y += dy * p + dx * bend;
  }
  const pressed = Math.max(0, ...stops.map((stop, i) => {
    const held = stops[i + 1]?.drag && atMs >= stop.at && atMs <= stops[i + 1]!.at ? 1 : 0;
    if (!stop.press) return held;
    return Math.max(held, Math.sin(clamp((atMs - stop.at + PRESS_MS / 2) / PRESS_MS, 0, 1) * Math.PI));
  }));
  const startsAt = first.at - WAIT_MS - (first.ms ?? ARRIVE_MS);
  const alpha = clamp((atMs - startsAt) / 120, 0, 1) * (1 - clamp((atMs - last.at - restMs) / FADE_MS, 0, 1));
  return { x, y, alpha, scale: 1 - 0.14 * pressed };
}

/** How far a button is pressed in, for the button itself. */
export const pressAt = (atMs: number, at: number): number => 1 - 0.07 * Math.sin(clamp((atMs - at + PRESS_MS / 2) / PRESS_MS, 0, 1) * Math.PI);

const ARROW = [0, 0, 0, 17, 4.2, 13.2, 7, 19.6, 10, 18.3, 7.2, 12, 12.6, 12];

export function drawHand({ pen }: Shot, { x, y, alpha, scale }: Hand): void {
  if (alpha <= 0.01) return;
  const s = 1.25 * scale;
  const place = (dx: number, dy: number) => ARROW.map((at, i) => (i % 2 ? y + dy : x + dx) + at * s);
  pen.shapes.push(
    { points: place(1.5, 2.5), stroke: 4, color: 0x000000, fill: 0x000000, alpha: 0.3 * alpha },
    { points: [...place(0, 0), x, y], stroke: 1.2, color: 0x000000, fill: 0xffffff, alpha },
  );
}

/** Draws the pointer on its way through all stops. */
export const point = (shot: Shot, stops: readonly Stop[], from?: { x: number; y: number }, restMs?: number): void => drawHand(shot, handAt(shot, stops, from, restMs));
