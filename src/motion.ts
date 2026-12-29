import type { Drawing } from "doomed";
import type { MotionScene, SimScene } from "./motion/grammar";
import { drawKicker } from "./motion/primitives";
import { renderBars, renderMatrix, renderStack } from "./motion/scenes-data";
import { renderContrast, renderFlow, renderTimeline } from "./motion/scenes-linear";
import { simGuardrailBypass, simTestVsScreen } from "./motion/sim/ch1";
import { simPlanPruning, simWideFanout } from "./motion/sim/ch2";
import { simMockupMorph, simModelRouter } from "./motion/sim/ch3";
import { simAgentDoorway, simFilmHarness } from "./motion/sim/ch4";
import { simDailyRetro, simRootCauseTree } from "./motion/sim/ch5";
import { simBwfGitRiver, simFgCoachLoop } from "./motion/sim/ch6";
import { createSimCtx } from "./motion/sim-core";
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

function renderSim(
  shapes: Drawing[],
  scene: SimScene,
  width: number,
  height: number,
  words: readonly TimedWord[],
  durationMs: number,
  atMs: number,
): void {
  drawKicker(shapes, width, scene.kicker);
  const ctx = createSimCtx(shapes, scene, width, height, words, durationMs, atMs);
  switch (scene.id) {
    case "guardrail-bypass":
      simGuardrailBypass(ctx);
      break;
    case "test-vs-screen":
      simTestVsScreen(ctx);
      break;
    case "wide-fanout":
      simWideFanout(ctx);
      break;
    case "plan-pruning":
      simPlanPruning(ctx);
      break;
    case "model-router":
      simModelRouter(ctx);
      break;
    case "mockup-morph":
      simMockupMorph(ctx);
      break;
    case "agent-doorway":
      simAgentDoorway(ctx);
      break;
    case "film-harness":
      simFilmHarness(ctx);
      break;
    case "root-cause-tree":
      simRootCauseTree(ctx);
      break;
    case "daily-retro":
      simDailyRetro(ctx);
      break;
    case "bwf-git-river":
      simBwfGitRiver(ctx);
      break;
    case "fg-coach-loop":
      simFgCoachLoop(ctx);
      break;
  }
}

/** Renders any typed MotionScene into 120 FPS frameless vector shapes. */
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
