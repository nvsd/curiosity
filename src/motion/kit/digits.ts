/** An arc of an ellipse, in a box from 0, 0 to 1, 1. Angles are in degrees, clockwise from the right. */
function arc(cx: number, cy: number, rx: number, ry: number, from: number, to: number): number[] {
  const points: number[] = [];
  const steps = Math.max(4, Math.ceil(Math.abs(to - from) / 9));
  for (let i = 0; i <= steps; i++) {
    const angle = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    points.push(cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry);
  }
  return points;
}

/** The strokes of each letter that can be drawn larger than text. */
export const DIGITS: Record<string, number[][]> = {
  "0": [arc(0.5, 0.5, 0.5, 0.5, 0, 360)],
  "1": [[0.15, 0.2, 0.55, 0, 0.55, 1]],
  "2": [[...arc(0.5, 0.28, 0.46, 0.28, 190, 385), 0, 1, 1, 1]],
  "3": [[...arc(0.47, 0.26, 0.42, 0.26, 200, 450), ...arc(0.47, 0.75, 0.5, 0.25, 270, 515)]],
  "4": [[0.72, 1, 0.72, 0, 0, 0.7, 1, 0.7]],
  "5": [[0.92, 0, 0.16, 0, 0.08, 0.45, ...arc(0.46, 0.68, 0.5, 0.32, 230, 505)]],
  "6": [[0.78, 0, ...arc(0.5, 0.67, 0.5, 0.33, 195, 555)]],
  "7": [[0, 0, 1, 0, 0.36, 1]],
  "8": [arc(0.5, 0.25, 0.41, 0.25, 90, 450), arc(0.5, 0.75, 0.5, 0.25, -90, 270)],
  "9": [[0.22, 1, ...arc(0.5, 0.33, 0.5, 0.33, 15, -345)]],
  "/": [[0.1, 1.05, 0.9, -0.05]],
  "×": [[0.12, 0.35, 0.82, 0.88], [0.82, 0.35, 0.12, 0.88]],
  s: [[...arc(0.42, 0.57, 0.32, 0.17, -20, -240), ...arc(0.42, 0.84, 0.34, 0.16, -60, 160)]],
};
