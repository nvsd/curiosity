import { clamp, type Drawing, ease, type Easing } from "doomed";
import { matchPhrase, type TimedWord } from "../subtitles";
import type { Pen, Rect } from "./pen";

/** Where the lesson's own controls are, in pixels. */
export interface ControlPlaces {
  track: { x: number; y: number; width: number };
  play: { x: number; y: number };
  speed: { x: number; y: number };
}

/** One moment of a scene. The same time always gives the same picture. */
export interface Shot<Cue extends string = string> {
  atMs: number;
  durationMs: number;
  /** When each cue is said. */
  t: Record<Cue, number>;
  /** When each cue has been said. */
  end: Record<Cue, number>;
  /** The whole window, in pixels. */
  room: { width: number; height: number };
  /** The part of the window beside the words, in pixels. */
  stage: Rect;
  isNarrow: boolean;
  /** People who asked for less motion see things fade where they would move. */
  isStill: boolean;
  controls: ControlPlaces;
  /** Which part this is, how long all of them are, and the color of the lesson. */
  part: { index: number; count: number; lengths: readonly number[]; color: number };
  media: (name: string) => string;
  pen: Pen;
  /** How far a change is that starts at a time and takes this long, from 0 to 1. */
  p: (fromMs: number, ms: number, curve?: Easing) => number;
  /** The same for something that moves. It is there at once for people who asked for less motion. */
  move: (fromMs: number, ms: number, curve?: Easing) => number;
}

/** What happens to the narrator's words. */
export interface WordsLook {
  /** Paragraphs move by this many pixels. */
  shift?: (paragraph: number) => number;
  /** The words are at the bottom, over a picture that fills the window. */
  isSubtitle?: boolean;
  /** How many of the words have gone out, from 0 to 1. They go in the order in which they were said. */
  out?: number;
}

/** What a picture of the lesson's controls shows. The real ones come back as soon as the viewer moves. */
export interface ControlsLook {
  alpha: number;
  ratio?: number;
  isPlaying?: boolean;
  speed?: number;
  lit?: "play" | "speed";
  /** How much of the parts to come is shown as if it were over. */
  finish?: number;
}

/** A question with one button. When it is pressed, the narrator says something else, in a recording of its own. */
export interface Ask<S> {
  label: string;
  /** When the button works. */
  during: (shot: S) => { from: number; to: number };
  /** Where the button is, in pixels. */
  place: (shot: S) => Rect;
  says: string;
  instead: string;
}

export interface Scene {
  cues: Record<string, string>;
  /** Pictures that have to be there before they are shown. */
  pictures?: readonly string[];
  draw: (shot: Shot) => void;
  words?: (shot: Shot) => WordsLook;
  controls?: (shot: Shot) => ControlsLook | undefined;
  /** The controls are hidden when it starts, because it draws its own picture of them. */
  startsAlone?: boolean;
  /** Nothing but the button to go on is there when it is over, until the viewer moves. */
  endsAlone?: boolean;
  /** A silence that ends when the viewer presses play. */
  hold?: (shot: Shot) => { from: number; to: number };
  /** Asks the viewer to press a button, and goes on without them after a while. */
  ask?: Ask<Shot>;
}

export interface SceneOf<Cue extends string> extends Omit<Scene, "cues" | "draw" | "words" | "controls" | "hold" | "ask"> {
  draw: (shot: Shot<Cue>) => void;
  words?: (shot: Shot<Cue>) => WordsLook;
  controls?: (shot: Shot<Cue>) => ControlsLook | undefined;
  hold?: (shot: Shot<Cue>) => { from: number; to: number };
  ask?: Ask<Shot<Cue>>;
}

/** A scene moves on words of the narration. Each cue is one or more words, in the order they are said. */
export const scene = <const Cues extends Record<string, string>>(cues: Cues, parts: SceneOf<Extract<keyof Cues, string>>): Scene => ({ cues, ...parts }) as unknown as Scene;

/** When each cue is said, and the cues that aren't said at all. */
export function placeCues(cues: Record<string, string>, words: readonly TimedWord[]) {
  const t: Record<string, number> = {};
  const end: Record<string, number> = {};
  const missing: string[] = [];
  let from = 0;
  for (const [name, phrase] of Object.entries(cues)) {
    const at = matchPhrase(words, phrase, from);
    if (at < 0) {
      missing.push(name);
      t[name] = end[name] = 0;
      continue;
    }
    const count = phrase.trim().split(/\s+/).length;
    t[name] = words[at]!.start;
    end[name] = words[at + count - 1]!.end;
    from = at + count;
  }
  return { t, end, missing };
}

export const progress = (atMs: number) => (fromMs: number, ms: number, curve: Easing = "inOut") => ease(clamp((atMs - fromMs) / Math.max(1, ms), 0, 1), curve);

/** How visible something is that comes and goes. */
export const during = (shot: Shot, fromMs: number, toMs: number, ms = 340): number => shot.p(fromMs, ms) * (1 - shot.p(toMs, ms));

export type Drawn = Drawing[];
