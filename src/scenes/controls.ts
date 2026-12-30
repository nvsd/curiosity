import { clamp, iconDrawing } from "doomed";
import "../components/icons";
import type { ControlsLook, Shot } from "./scene";

const TRACK = 0x2d323b;
const TEXT = 0xf2f2ed;
const MUTED = 0x9499a3;

/** A picture of the lesson's own controls, exactly where they are, for when the narrator uses them. */
export function drawControls(shot: Shot, look: ControlsLook): void {
  const { pen, atMs, durationMs, controls, part: { index, count } } = shot;
  const { alpha, ratio = atMs / durationMs, isPlaying = true, speed = 1, lit, finish = 0 } = look;
  if (alpha <= 0.01) return;
  const { shapes } = pen;
  const { track, play, parts, speed: speedAt } = controls;
  const x = track.width * clamp(ratio, 0, 1);
  shapes.push(
    { box: true, x: track.x, y: track.y - 1.5, width: track.width, height: 3, radius: 1.5, color: TRACK, alpha },
    { box: true, x: track.x, y: track.y - 1.5, width: x, height: 3, radius: 1.5, color: TEXT, alpha },
    { circle: true, x: track.x + clamp(x, 6, track.width - 6), y: track.y, radius: 6, color: TEXT, alpha },
  );
  const glow = (cx: number, cy: number, width: number) => shapes.push({ box: true, x: cx - width / 2, y: cy - 18, width, height: 36, radius: 8, color: 0x252930, alpha });
  if (lit === "play") glow(play.x, play.y, 36);
  if (lit === "speed") glow(speedAt.x, speedAt.y, 48);
  for (const part of [...iconDrawing(isPlaying ? "pause" : "play", play.x - 9, play.y - 9, 18, TEXT), ...iconDrawing("restart", play.x + 31, play.y - 9, 18, TEXT)]) shapes.push(Object.assign(part, { alpha }));
  for (let i = 0; i < count; i++) {
    shapes.push({ x: parts.x + i * 36 + 18, y: parts.y - 9, text: String(i + 1), size: "sm", align: "center", color: i === index ? TEXT : MUTED, alpha });
  }
  shapes.push({ x: speedAt.x, y: speedAt.y - 9, text: `${speed}×`, size: "sm", align: "center", color: lit === "speed" ? TEXT : MUTED, alpha });
  if (finish > 0) {
    const [cx, cy] = [shot.room.width / 2, play.y];
    shapes.push({ box: true, x: cx - 44, y: cy - 18, width: 88, height: 36, radius: 8, color: 0xcf3d12, alpha: finish * alpha }, { x: cx, y: cy - 11, text: "Finish", size: "md", bold: "medium", align: "center", color: 0xffffff, alpha: finish * alpha });
  }
}
