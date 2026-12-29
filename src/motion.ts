import type { Drawing } from "doomed";
import type { MotionScene } from "./motion/grammar";
import { renderBars, renderMatrix, renderStack } from "./motion/scenes-data";
import { renderContrast, renderFlow, renderTimeline } from "./motion/scenes-linear";
import { renderSim } from "./motion/sims";
import type { TimedWord } from "./subtitles";

export type {
  BarItem,
  BarsScene,
  ContrastItem,
  ContrastScene,
  ContrastSide,
  FlowScene,
  FlowStep,
  MatrixPoint,
  MatrixScene,
  MotionScene,
  Quadrant,
  SimId,
  SimScene,
  StackLayer,
  StackScene,
  TimelineScene,
  TimelineStop,
  Tone,
} from "./motion/grammar";
export { parseMotionScene } from "./motion/grammar";
export { resolveCueMs } from "./motion/primitives";

/** Draws a scene at a time in its narration. */
export function buildMotionShapes(
  scene: MotionScene,
  width: number,
  height: number,
  words: readonly TimedWord[],
  durationMs: number,
  atMs: number,
): Drawing[] {
  const shapes: Drawing[] = [];
  switch (scene.kind) {
    case "sim":
      renderSim(shapes, scene, width, height, words, durationMs, atMs);
      break;
    case "flow":
      renderFlow(shapes, scene, width, height, words, durationMs, atMs);
      break;
    case "contrast":
      renderContrast(shapes, scene, width, height, words, durationMs, atMs);
      break;
    case "bars":
      renderBars(shapes, scene, width, height, words, durationMs, atMs);
      break;
    case "matrix":
      renderMatrix(shapes, scene, width, height, words, durationMs, atMs);
      break;
    case "stack":
      renderStack(shapes, scene, width, height, words, durationMs, atMs);
      break;
    case "timeline":
      renderTimeline(shapes, scene, width, height, words, durationMs, atMs);
      break;
  }
  return shapes;
}
