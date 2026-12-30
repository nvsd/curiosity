import { dontOverthinkThePrompt } from "./dont-overthink-the-prompt";
import { lookAtWhatAlreadyExists } from "./look-at-what-already-exists";
import { mockItUpThenShipIt } from "./mock-it-up-then-ship-it";
import { haveTheAiCheckItsOwnWork } from "./have-the-ai-check-its-own-work";
import { oneThingPerTest } from "./one-thing-per-test";
import { finishItThenShowIt } from "./finish-it-then-show-it";
import { automateYourselfOut } from "./automate-yourself-out";
import { keepAgentsMdSlim } from "./keep-agents-md-slim";
import { removeLawsAndGates } from "./remove-laws-and-gates";
import type { Scene } from "./scene";
import { askOf as askIn, holdOf as holdIn } from "./shot";

export { buttonOf, drawScene, type Setting, shotOf, wordsOf } from "./shot";
export type { Scene } from "./scene";

/** Everything that is drawn as a scene. A part of a lesson names its scene. */
export const SCENES: Record<string, Scene> = {
  ...dontOverthinkThePrompt,
  ...lookAtWhatAlreadyExists,
  ...mockItUpThenShipIt,
  ...haveTheAiCheckItsOwnWork,
  ...oneThingPerTest,
  ...finishItThenShowIt,
  ...automateYourselfOut,
  ...keepAgentsMdSlim,
  ...removeLawsAndGates,
};

/** The scene that a part names, if it names one. */
export function sceneOf(layersJson: string): Scene | undefined {
  const name = /^\{"scene":"([\w/-]+)"\}$/.exec(layersJson)?.[1];
  return name ? SCENES[name] : undefined;
}

interface Beat {
  layersJson: string;
  text: string;
  timingsJson: string;
  durationMs: number;
}

/** The silence in a part that ends when the viewer presses play. */
export function holdOf(beat: Beat): { from: number; to: number } | undefined {
  const scene = sceneOf(beat.layersJson);
  return scene && holdIn(scene, beat);
}

/** When the viewer can press the button of a part. */
export function askOf(beat: Beat): { from: number; to: number } | undefined {
  const scene = sceneOf(beat.layersJson);
  return scene && askIn(scene, beat);
}

/** What the narrator says when the viewer pressed the button of a part. The times of the words are the same. */
export function approvedOf<B extends Beat & { audioUrl: string }>(beat: B): B | undefined {
  const ask = sceneOf(beat.layersJson)?.ask;
  return ask && { ...beat, text: beat.text.replace(ask.says, ask.instead), audioUrl: beat.audioUrl.replace(/\.mp3$/, "-approved.mp3") };
}
