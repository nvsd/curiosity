import type { Drawing } from "doomed";
import { parseScriptWords, type TimedWord } from "../subtitles";
import { drawControls } from "./controls";
import { Pen, type Rect } from "./pen";
import { placeCues, progress, type Scene, type Shot, type WordsLook } from "./scene";

/** The size of a stage in units. Everything a scene shows fits in it, unless it means to leave. */
export const STAGE = { width: 480, height: 400 };

export interface Setting {
  atMs: number;
  durationMs: number;
  words: readonly TimedWord[];
  room: { width: number; height: number };
  stage: Rect;
  isNarrow: boolean;
  isStill?: boolean;
  part: { index: number; count: number };
  /** Where the sound of this part is. Its pictures are beside it. */
  audioUrl: string;
  /** The real controls are there, so no picture of them is. */
  hasControls?: boolean;
}

/** From the middle of one part's number to the next. */
const PART_STEP = 29.5;

/** Where the controls of the lesson are. The theater puts them there. */
export function placesOf({ width, height }: { width: number; height: number }, partCount: number) {
  const row = height - 41;
  return {
    track: { x: 24, y: height - 80 + 9.5, width: width - 48 },
    play: { x: 38, y: row },
    parts: { x: width - 74 - (partCount - 1) * PART_STEP, y: row },
    speed: { x: width - 40, y: row },
  };
}

/** Everything a scene has to know about one moment. */
export function shotOf(scene: Scene, setting: Setting): Shot {
  const { atMs, words, room, stage, part, audioUrl, isStill = false } = setting;
  const { t, end } = placeCues(scene.cues, words);
  const k = Math.min(stage.width / STAGE.width, stage.height / STAGE.height, 1.5);
  const media = `${audioUrl.slice(0, audioUrl.lastIndexOf("/"))}/`;
  const p = progress(atMs);
  return {
    atMs,
    durationMs: setting.durationMs,
    t,
    end,
    room,
    stage,
    isNarrow: setting.isNarrow,
    isStill,
    controls: placesOf(room, part.count),
    part,
    media: (name) => `${media}${name}.webp`,
    pen: new Pen([], stage.x + stage.width / 2, stage.y + stage.height / 2, k),
    p,
    move: isStill ? (fromMs) => Number(atMs >= fromMs) : p,
  };
}

/** What happens to the words at one moment. */
export const wordsOf = (scene: Scene, setting: Setting): WordsLook | undefined => scene.words?.(shotOf(scene, setting));

/** What the screen shows at one moment, from back to front. */
export function drawScene(scene: Scene, setting: Setting): Drawing[] {
  const shot = shotOf(scene, setting);
  const { shapes } = shot.pen;
  // A picture that isn't visible yet is still loaded, so that it's there on time.
  for (const name of scene.pictures ?? []) shapes.push({ image: shot.media(name), x: 0, y: 0, width: 1, height: 1, alpha: 0 });
  const controls = setting.hasControls ? undefined : scene.controls?.(shot);
  if (controls) drawControls(shot, controls);
  scene.draw(shot);
  return shapes;
}

type Beat = { text: string; timingsJson: string; durationMs: number };

/** A part from its start, for the times of its words. */
const startOf = (scene: Scene, beat: Beat): Shot => {
  const room = { width: 1280, height: 720 };
  return shotOf(scene, { atMs: 0, ...timedPart(beat.text, beat.timingsJson, beat.durationMs), room, stage: { x: 0, y: 0, ...room }, isNarrow: false, part: { index: 0, count: 1 }, audioUrl: "" });
};

/** The silence in a part that ends when the viewer presses play. */
export const holdOf = (scene: Scene, beat: Beat): { from: number; to: number } | undefined => scene.hold?.(startOf(scene, beat));

/** When the button of a part works. */
export const askOf = (scene: Scene, beat: Beat): { from: number; to: number } | undefined => scene.ask?.during(startOf(scene, beat));

/** The button that the viewer can press at one moment. */
export function buttonOf(scene: Scene, setting: Setting): { label: string; place: Rect } | undefined {
  const shot = shotOf(scene, setting);
  const times = scene.ask?.during(shot);
  if (!scene.ask || !times || setting.atMs < times.from || setting.atMs >= times.to) return undefined;
  return { label: scene.ask.label, place: scene.ask.place(shot) };
}

/** The words of a part, and how long it is. */
export function timedPart(text: string, timingsJson: string, durationMs: number) {
  const { words, durationMs: scriptMs } = parseScriptWords(text, timingsJson);
  return { words, durationMs: Math.max(durationMs, scriptMs) };
}
