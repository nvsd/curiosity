import { dontOverthinkThePrompt } from "./dont-overthink-the-prompt";
import { lookAtWhatAlreadyExists } from "./look-at-what-already-exists";
import { mockItUpThenShipIt } from "./mock-it-up-then-ship-it";
import { haveTheAiCheckItsOwnWork } from "./have-the-ai-check-its-own-work";
import { oneThingPerTest } from "./one-thing-per-test";
import { finishItThenShowIt } from "./finish-it-then-show-it";
import type { Scene } from "./scene";
import { holdOf as holdIn } from "./shot";

export { drawScene, type Setting, shotOf, wordsOf } from "./shot";
export type { Scene } from "./scene";

/** Everything that is drawn as a scene. A part of a lesson names its scene. */
export const SCENES: Record<string, Scene> = {
  ...dontOverthinkThePrompt,
  ...lookAtWhatAlreadyExists,
  ...mockItUpThenShipIt,
  ...haveTheAiCheckItsOwnWork,
  ...oneThingPerTest,
  ...finishItThenShowIt,
};

/** The scene that a part names, if it names one. */
export function sceneOf(layersJson: string): Scene | undefined {
  const name = /^\{"scene":"([\w/-]+)"\}$/.exec(layersJson)?.[1];
  return name ? SCENES[name] : undefined;
}

/** The silence in a part that ends when the viewer presses play. */
export const holdOf = (beat: { layersJson: string; text: string; timingsJson: string; durationMs: number }) => holdIn(sceneOf(beat.layersJson), beat);
