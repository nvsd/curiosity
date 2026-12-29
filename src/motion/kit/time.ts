import { clamp } from "doomed";
import type { TimedWord } from "../../subtitles";

const letters = (word: string): string => word.toLowerCase().replace(/[^a-z0-9]/g, "");

export const mix = (from: number, to: number, u: number): number => from + (to - from) * u;
export const smooth = (u: number): number => {
  const v = clamp(u, 0, 1);
  return v * v * (3 - 2 * v);
};
export const easeOut = (u: number): number => 1 - (1 - clamp(u, 0, 1)) ** 3;
export const easeIn = (u: number): number => clamp(u, 0, 1) ** 3;

/** The same number from 0 to 1 for the same seed, so a scene looks the same each time it's drawn. */
export const chance = (seed: number): number => {
  const n = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return n - Math.floor(n);
};

export type Key = readonly [at: number, value: number, how?: "smooth" | "in" | "out" | "hold"];

/** When things happen in a scene. All times are in seconds. */
export class Clock {
  readonly t: number;
  private readonly known = new Map<string, number>();

  constructor(
    private readonly words: readonly TimedWord[],
    readonly length: number,
    atMs: number,
    /** How long the narration was when the scene was made. */
    private readonly made: number,
  ) {
    this.t = atMs / 1000;
  }

  /** A moment that no word marks. */
  time(seconds: number): number {
    return (seconds / this.made) * this.length;
  }

  /** When the narrator says a word. `near` says which time, if it's said more than once, and is used if it's never said. */
  say(word: string, near: number): number {
    const name = `${word}@${near}`;
    const known = this.known.get(name);
    if (known !== undefined) return known;
    const about = this.time(near);
    const key = letters(word);
    let best = about;
    let distance = Infinity;
    for (const one of this.words) {
      const start = one.start / 1000;
      if (Math.abs(start - about) >= distance || !one.display.split(/[—\s]/).some((part) => letters(part) === key)) continue;
      distance = Math.abs(start - about);
      best = start;
    }
    this.known.set(name, best);
    return best;
  }

  /** From 0 to 1, starting at a moment. */
  go(from: number, seconds = 0.6): number {
    return smooth((this.t - from) / seconds);
  }

  /** There between two moments, and fades in and out. */
  during(from: number, to: number, fade = 0.4): number {
    return Math.min(smooth((this.t - from) / fade), 1 - smooth((this.t - to) / fade));
  }

  /** From 0 to 1 like something on a spring: too far, back, and still. */
  spring(from: number, seconds = 0.7, bounce = 1): number {
    const u = (this.t - from) / seconds;
    if (u <= 0) return 0;
    if (u >= 1.6) return 1;
    return 1 - Math.exp(-5.2 * u) * Math.cos(u * Math.PI * 2.1 * bounce);
  }

  /** 1 at a moment and quickly less, such as after a hit. */
  hit(at: number, seconds = 0.45): number {
    const u = (this.t - at) / seconds;
    return u < 0 || u > 1 ? 0 : (1 - u) ** 2;
  }

  /** The value now, on the way from key to key. `how` is how it gets to that key. */
  keys(...keys: readonly Key[]): number {
    const next = keys.findIndex(([at]) => at > this.t);
    if (next === 0) return keys[0]![1];
    if (next === -1) return keys[keys.length - 1]![1];
    const [from, to] = [keys[next - 1]!, keys[next]!];
    const u = (this.t - from[0]) / Math.max(0.001, to[0] - from[0]);
    const how = to[2] ?? "smooth";
    if (how === "hold") return from[1];
    return mix(from[1], to[1], how === "smooth" ? smooth(u) : how === "in" ? clamp(u, 0, 1) ** 2 : 1 - (1 - clamp(u, 0, 1)) ** 2);
  }

  /** Wanders between -1 and 1. */
  sway(seed: number, speed = 1): number {
    return (Math.sin(this.t * speed * 1.3 + seed * 5.1) + Math.sin(this.t * speed * 2.17 + seed * 2.3)) / 2;
  }
}
