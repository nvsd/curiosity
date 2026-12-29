import { Canvas, type Drawing } from "doomed";
import { buildMotionShapes, parseMotionScene } from "../motion";
import { enlarge, isRoomy, LARGER } from "../motion/enlarge";
import type { TimedWord } from "../subtitles";

export interface AnimatedStageProps {
  title: string;
  layersJson: string;
  words: readonly TimedWord[];
  durationMs: number;
  atMs: number;
  width: number;
  height: number;
}

const standby = (width: number, height: number, title: string): Drawing[] => [
  { x: width / 2, y: height / 2 - 24, text: title, size: "lg", color: "text", align: "center" },
  { x: width / 2, y: height / 2 + 8, text: "Drawing this part…", size: "sm", color: "muted", align: "center" },
];

/** The animation. It has no frame, so it and the subtitles are one picture. */
export function AnimatedStage({ title, layersJson, words, durationMs, atMs, width, height }: AnimatedStageProps) {
  const scene = parseMotionScene(layersJson);
  const draw = (w: number, h: number) => (scene ? buildMotionShapes(scene, w, h, words, durationMs, atMs) : standby(w, h, title));
  // An illustrated scene fits itself to the room.
  const shapes = scene?.kind !== "sim" && isRoomy(width, height) ? enlarge(draw(width / LARGER, height / LARGER)) : draw(width, height);
  return <Canvas plain label={title} width={width} height={height} shapes={shapes} />;
}
