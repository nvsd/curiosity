import { Canvas, type Drawing } from "doomed";
import { buildMotionShapes, parseMotionScene } from "../motion";
import type { TimedWord } from "../subtitles";

export interface AnimatedStageProps {
  title: string;
  status: string;
  layersJson: string;
  fallbackImageUrl: string;
  words: readonly TimedWord[];
  durationMs: number;
  atMs: number;
  width: number;
  height: number;
}

function buildStandbyShapes(width: number, height: number, title: string, status: string, atMs: number): Drawing[] {
  const pulse = 0.5 + 0.5 * Math.sin(atMs / 460);
  const shapes: Drawing[] = [
    { box: true, x: 0, y: 0, width, height, color: 0x070809, border: 0x282d37, borderWidth: 1, radius: 8 },
  ];

  // Precision dot-matrix grid
  for (let gx = 28; gx < width - 20; gx += 36) {
    for (let gy = 36; gy < height - 18; gy += 32) {
      shapes.push({ circle: true, x: gx, y: gy, radius: 0.9, color: 0x181c24, alpha: 0.9 });
    }
  }

  const caption =
    status === "illustrating"
      ? "COMPOSING MOTION SCENE…"
      : status === "voicing"
        ? "SYNTHESIZING VOICE…"
        : "STANDBY // LOADING BEAT…";

  shapes.push(
    { circle: true, x: width / 2, y: height / 2 - 12, radius: 34 + pulse * 8, color: 0xe84a1b, alpha: 0.1 + pulse * 0.08 },
    { circle: true, x: width / 2, y: height / 2 - 12, radius: 4, color: 0xe84a1b, alpha: 0.7 + pulse * 0.3 },
    { x: width / 2, y: height / 2 + 12, text: title, size: "md", color: 0xf2f2ed, bold: true, align: "center" },
    { x: width / 2, y: height / 2 + 36, text: caption, size: "xs", color: 0x8d939e, mono: true, align: "center" },
  );

  return shapes;
}

/** 120 FPS pure-code Teenage Engineering OLED motion-graphics stage driven deterministically by `atMs`. */
export function AnimatedStage({ title, status, layersJson, words, durationMs, atMs, width, height }: AnimatedStageProps) {
  const scene = parseMotionScene(layersJson);
  const shapes = scene
    ? buildMotionShapes(scene, width, height, words, durationMs, atMs)
    : buildStandbyShapes(width, height, title, status, atMs);

  return <Canvas plain label={title} width={width} height={height} shapes={shapes} />;
}
