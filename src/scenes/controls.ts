import { type Drawing, iconDrawing } from "doomed";
import "../components/icons";
import { clock, PAPER, QUIET } from "../course";
import { drawTimeline } from "../timeline";
import type { ControlsLook, Shot } from "./scene";

/** A picture of the lesson's own controls, exactly where they are, for when the narrator uses them. The line is always there. */
export function drawControls(shot: Shot, look: ControlsLook | undefined, line: number): void {
  const { pen, atMs, durationMs, controls, part } = shot;
  const { alpha = 0, ratio = atMs / durationMs, isPlaying = true, speed = 1, lit, finish = 0 } = look ?? {};
  const { shapes } = pen;
  const { track, play, speed: speedAt } = controls;
  drawTimeline(shapes, { lengths: part.lengths, index: part.index, ratio: alpha > 0.01 ? ratio : atMs / durationMs, color: part.color }, track, { alpha: line, rest: alpha > 0.01 ? finish : 0 });
  if (alpha <= 0.01) return;
  const glow = (cx: number, cy: number, width: number) => shapes.push({ box: true, x: cx - width / 2, y: cy - 18, width, height: 36, radius: 18, color: 0x252930, alpha });
  if (lit === "play") glow(play.x, play.y, 36);
  if (lit === "speed") glow(speedAt.x, speedAt.y, 48);
  const icons: Drawing[] = [...iconDrawing(isPlaying ? "pause" : "play", play.x - 8, play.y - 8, 16, PAPER), ...iconDrawing("restart", play.x + 24, play.y - 8, 16, PAPER)];
  for (const icon of icons) shapes.push(Object.assign(icon, { alpha }));
  const before = part.lengths.slice(0, part.index).reduce((sum, length) => sum + length, 0);
  const all = part.lengths.reduce((sum, length) => sum + length, 0);
  shapes.push({ x: play.x + 54, y: play.y - 9, text: `${clock(before + ratio * durationMs)} / ${clock(all)}`, size: "sm", color: QUIET, alpha });
  shapes.push({ x: speedAt.x, y: speedAt.y - 9, text: `${speed}×`, size: "sm", align: "center", color: lit === "speed" ? PAPER : QUIET, alpha });
}
