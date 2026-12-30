import type { TheaterBeat } from "./components/theater";
import { askOf, holdOf, sceneOf } from "./scenes";
import { parseScriptWords } from "./subtitles";

/** How long the controls of a lesson stay after someone moves the pointer or presses a key. */
const CONTROLS_MS = 2200;
export const SPEEDS = [1, 1.25, 1.5, 2, 0.75];

export interface Player {
  controls: boolean;
  controlsUntil: number;
  beatIndex: number;
  atMs: number;
  isPlaying: boolean;
  /** Whether the viewer pressed the button that this part asks them to press. */
  isApproved: boolean;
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

/** The controls are there while the lesson waits, and for a moment after the viewer moves. */
export function hasControls(s: Player, beat: TheaterBeat | undefined): boolean {
  if (s.controls || s.isPlaying) return s.controls;
  return !(beat && s.atMs >= durationOfBeat(beat) && sceneOf(beat.layersJson)?.endsAlone);
}

/** Shows the controls when a part starts, unless its scene needs them out of the way. */
function greet(s: Player, beat: TheaterBeat | undefined, now: number): void {
  wake(s, now);
  if (beat && sceneOf(beat.layersJson)?.startsAlone) [s.controls, s.controlsUntil] = [false, 0];
}

/** Plays a part from its start. When it comes after another one, the controls stay as they are. */
export function start(s: Player, beats: readonly TheaterBeat[], index: number, now: number, isNext = false): void {
  s.beatIndex = index;
  s.atMs = 0;
  s.isPlaying = true;
  s.isApproved = false;
  if (!isNext || sceneOf(beats[index]?.layersJson ?? "")?.startsAlone) greet(s, beats[index], now);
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

/** Moves to a time. Before the question, nobody has answered it yet. */
export function seek(s: Player, beat: TheaterBeat, atMs: number): void {
  // At 0, it would wait to be started.
  s.atMs = Math.round(Math.min(Math.max(atMs, 1), durationOfBeat(beat)));
  const ask = askOf(beat);
  if (ask && s.atMs < ask.to) s.isApproved = false;
}

/** The viewer pressed the button in time, so the narrator goes on at once. */
export function approve(s: Player, beat: TheaterBeat): void {
  const ask = askOf(beat);
  if (!ask || s.atMs < ask.from || s.atMs >= ask.to) return;
  s.isApproved = true;
  s.atMs = ask.to;
  s.isPlaying = true;
}

/** Whether only the scene's last picture is there, with a button to go on. */
export const isAlone = (beat: TheaterBeat): boolean => sceneOf(beat.layersJson)?.endsAlone ?? false;
