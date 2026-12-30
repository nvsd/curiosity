import { dontOverthinkThePrompt } from "./dont-overthink-the-prompt";
import { lookAtWhatAlreadyExists } from "./look-at-what-already-exists";
import { mockItUpThenShipIt } from "./mock-it-up-then-ship-it";
import type { Scene } from "./scene";

export { drawScene, type Setting, shotOf, wordsOf } from "./shot";
export type { Scene } from "./scene";

/** Everything that is drawn as a scene. A part of a lesson names its scene. */
export const SCENES: Record<string, Scene> = {
  ...dontOverthinkThePrompt,
  ...lookAtWhatAlreadyExists,
  ...mockItUpThenShipIt,
};

/** The scene that a part names, if it names one. */
export function sceneOf(layersJson: string): Scene | undefined {
  const name = /^\{"scene":"([\w/-]+)"\}$/.exec(layersJson)?.[1];
  return name ? SCENES[name] : undefined;
}
