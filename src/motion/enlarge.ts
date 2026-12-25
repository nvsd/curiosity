import type { Drawing } from "doomed";

export const LARGER = 1.28;
const NEXT = { xs: "sm", sm: "md", md: "lg", lg: "xl", xl: "xl" } as const;

/** There is room to draw a scene larger, so that it fills a large window instead of floating in it. */
export const isRoomy = (width: number, height: number): boolean => width >= 1000 && height >= 460;

/** Makes a drawing larger. Text has only a few sizes, so it gets the next one. */
export const enlarge = (drawings: readonly Drawing[]): Drawing[] =>
  drawings.map((d): Drawing => {
    if ("points" in d) return { ...d, points: d.points.map((n) => n * LARGER), stroke: (d.stroke ?? 2) * 1.15 };
    if ("box" in d) {
      return { ...d, x: d.x * LARGER, y: d.y * LARGER, width: d.width * LARGER, height: d.height * LARGER, radius: (d.radius ?? 0) * LARGER };
    }
    if ("circle" in d) return { ...d, x: d.x * LARGER, y: d.y * LARGER, radius: d.radius * LARGER };
    if ("text" in d) return { ...d, x: d.x * LARGER, y: d.y * LARGER, size: NEXT[d.size ?? "md"] };
    return d;
  });
