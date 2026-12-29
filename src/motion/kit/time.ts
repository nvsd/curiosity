import { clamp } from "doomed";
import type { TimedWord } from "../../subtitles";

const letters = (word: string): string => word.toLowerCase().replace(/[^a-z0-9]/g, "");

export const mix = (from: number, to: number, u: number): number => from + (to - from) * u;
export const smooth = (u: number): number => {
  const v = clamp(u, 0, 1);
  return v * v * (3 - 2 * v);
};
export type Key = readonly [at: number, value: number];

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

  /** The value now, on the way from key to key. */
  keys(...keys: readonly Key[]): number {
    const next = keys.findIndex(([at]) => at > this.t);
    if (next === 0) return keys[0]![1];
    if (next === -1) return keys[keys.length - 1]![1];
    const [from, to] = [keys[next - 1]!, keys[next]!];
    return mix(from[1], to[1], smooth((this.t - from[0]) / Math.max(0.001, to[0] - from[0])));
  }
}
