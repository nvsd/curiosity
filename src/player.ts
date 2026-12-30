import type { TheaterBeat } from "./components/theater";
import { holdOf, sceneOf } from "./scenes";
import { parseScriptWords } from "./subtitles";

/** How long the controls of a lesson stay after someone moves the pointer or presses a key. */
const CONTROLS_MS = 2200;
export const SPEEDS = [1, 1.25, 1.5, 2, 0.75];

interface Player {
  controls: boolean;
  controlsUntil: number;
  beatIndex: number;
  atMs: number;
  isPlaying: boolean;
}

export function durationOfBeat(beat: TheaterBeat | undefined): number {
  if (!beat) return 1000;
  return Math.max(beat.durationMs, parseScriptWords(beat.text, beat.timingsJson).durationMs);
}

/** Shows the controls of a lesson, and hides them again a moment later if it plays. */
export function wake(s: Player, now: number): void {
  s.controls = true;
  s.controlsUntil = now + CONTROLS_MS;
}

/** Shows the controls when a part starts, unless its scene needs them out of the way. */
function greet(s: Player, beat: TheaterBeat | undefined, now: number): void {
  wake(s, now);
  if (beat && sceneOf(beat.layersJson)?.startsAlone) [s.controls, s.controlsUntil] = [false, 0];
}

/** Plays a part from its start. */
export function start(s: Player, beats: readonly TheaterBeat[], index: number, now: number): void {
  s.beatIndex = index;
  s.atMs = 0;
  s.isPlaying = true;
  greet(s, beats[index], now);
}

/** Play or pause. While the narrator holds still, it goes on instead. */
export function toggle(s: Player, beat: TheaterBeat, now: number): void {
  const hold = s.isPlaying ? holdOf(beat) : undefined;
  if (hold && s.atMs >= hold.from && s.atMs < hold.to) {
    s.atMs = hold.to;
    return;
  }
  s.isPlaying = !s.isPlaying;
  if (s.isPlaying && s.atMs === 0) greet(s, beat, now);
}
