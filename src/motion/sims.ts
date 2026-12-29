import type { Drawing } from "doomed";
import type { TimedWord } from "../subtitles";
import type { SimId, SimScene } from "./grammar";
import { Pen } from "./kit/pen";
import { Clock } from "./kit/time";
import { guardrailBypass } from "./sim/ch1";
import { testVsScreen } from "./sim/ch1-tests";
import { outcomeLoop } from "./sim/ch1-loop";
import { verifyLoop } from "./sim/ch1-verify";
import { planPruning, wideFanout } from "./sim/ch2";
import { mockupMorph, modelRouter } from "./sim/ch3";
import { agentDoorway, filmHarness } from "./sim/ch4";
import { dailyRetro, rootCauseTree } from "./sim/ch5";
import { bwfGitRiver } from "./sim/ch6";
import { fgCoachLoop } from "./sim/ch6-coach";

interface Sim {
  /** How long the narration was when the scene was made, in seconds. A new recording stretches everything. */
  made: number;
  draw: (pen: Pen, clock: Clock) => void;
}

const SIMS: Record<SimId, Sim> = {
  "guardrail-bypass": { made: 46.56, draw: guardrailBypass },
  "test-vs-screen": { made: 41.36, draw: testVsScreen },
  "verify-loop": { made: 53.38, draw: verifyLoop },
  "outcome-loop": { made: 43.93, draw: outcomeLoop },
  "wide-fanout": { made: 61.96, draw: wideFanout },
  "plan-pruning": { made: 62.14, draw: planPruning },
  "model-router": { made: 52.07, draw: modelRouter },
  "mockup-morph": { made: 47.16, draw: mockupMorph },
  "agent-doorway": { made: 52.79, draw: agentDoorway },
  "film-harness": { made: 53.89, draw: filmHarness },
  "root-cause-tree": { made: 57.08, draw: rootCauseTree },
  "daily-retro": { made: 51.41, draw: dailyRetro },
  "bwf-git-river": { made: 55.86, draw: bwfGitRiver },
  "fg-coach-loop": { made: 52.25, draw: fgCoachLoop },
};

/** Draws an illustrated scene. It follows the spoken words, so it doesn't need cues from the lesson. */
export function renderSim(shapes: Drawing[], scene: SimScene, width: number, height: number, words: readonly TimedWord[], durationMs: number, atMs: number): void {
  const sim = SIMS[scene.id];
  const pen = new Pen(shapes, width, height);
  sim.draw(pen, new Clock(words, durationMs / 1000, atMs, sim.made));
  pen.finish();
}
