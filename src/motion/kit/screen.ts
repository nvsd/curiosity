import { C, type Pen } from "./pen";

/** An app window. Its content is drawn from the middle of the room below its bar. */
export function appWindow(p: Pen, x: number, y: number, w: number, h: number, title: string, content?: () => void, look: { edge?: number; a?: number; scale?: number } = {}): void {
  p.group({ x, y, a: look.a, scale: look.scale }, () => {
    p.box(0, 0, w, h, { r: 10, fill: C.panel, edge: look.edge ?? C.line });
    p.box(0, -h / 2 + 32, w - 3, 1.2, { fill: C.line });
    p.text(-w / 2 + 16, -h / 2 + 16, title, { size: 14, color: C.soft, align: "start" });
    if (content) p.group({ y: 16 }, content);
  });
}

/** Lines of text that nobody has to read. */
export function lines(p: Pen, left: number, top: number, widths: readonly number[], color: number = C.line, gap = 14, height = 5, a = 1): void {
  widths.forEach((w, i) => p.box(left + w / 2, top + i * gap, w, height, { r: height / 2, fill: color, a }));
}

export function button(p: Pen, x: number, y: number, w: number, name: string, look: { main?: boolean; edge?: number; a?: number } = {}): void {
  p.box(x, y, w, 36, { r: 8, fill: look.main ? C.ink : C.raised, edge: look.edge ?? (look.main ? C.ink : C.dim), a: look.a });
  p.text(x, y, name, { size: 15, bold: true, color: look.main ? C.bg : C.ink, a: look.a });
}

/** A mouse pointer with its tip at x, y. `click` goes from 0 to 1. */
export function pointer(p: Pen, x: number, y: number, click = 0, a = 1): void {
  if (click > 0 && click < 1) p.ring(x, y, 6 + click * 16, C.ink, 1.6, (1 - click) * a);
  p.group({ x, y, a, scale: 0.9 }, () => p.shape([0, 0, 0, 25, 6, 19.5, 10.5, 29, 15, 27, 10.6, 17.8, 18.5, 17.5], C.ink, 1, C.bg, 2));
}

/** The corners of what is being recorded, with how long it has been. */
export function recording(p: Pen, w: number, h: number, seconds: number, a: number): void {
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) p.line([sx * w, sy * (h - 22), sx * w, sy * h, sx * (w - 22), sy * h], C.ink, 2, a);
  p.dot(w - 72, -h - 14, 4.5, C.bad, a);
  const whole = Math.max(0, Math.floor(seconds));
  p.text(w, -h - 14, `00:${String(whole).padStart(2, "0")}`, { size: 14, mono: true, align: "end", color: C.soft, a });
}

export const VIEWS = ["Chat", "Issues", "Changes", "Run Detail"] as const;

/** One of the four views of the app, in a room of w by h. */
export function view(p: Pen, kind: number, w: number, h: number): void {
  const u = w / 100;
  if (kind === 0) {
    p.box(-14 * u, -h * 0.28, 60 * u, 13 * u, { r: 3 * u, fill: C.raised });
    p.box(16 * u, 0, 56 * u, 13 * u, { r: 3 * u, fill: C.dim });
    p.box(-20 * u, h * 0.28, 48 * u, 13 * u, { r: 3 * u, fill: C.raised });
  } else if (kind === 1) {
    for (let i = 0; i < 4; i++) {
      const y = h * (-0.33 + i * 0.22);
      p.ring(-40 * u, y, 2.6 * u, C.soft, 1 * u);
      p.box((-32 + (58 - i * 8) / 2) * u, y, (58 - i * 8) * u, 3.6 * u, { r: 1.6 * u, fill: C.dim });
    }
  } else if (kind === 2) {
    for (let i = 0; i < 5; i++) {
      const wide = 72 - (i % 3) * 18;
      p.box((-42 + wide / 2) * u, h * (-0.36 + i * 0.18), wide * u, 5 * u, { r: 1.6 * u, fill: i % 3 === 1 ? C.bad : i % 3 === 2 ? C.good : C.dim, a: 0.75 });
    }
  } else {
    p.line([-42, 0.2, -22, 0.02, -4, 0.12, 14, -0.2, 40, -0.3].map((n, i) => (i % 2 ? n * h : n * u)), C.ink, 1.8 * u);
    p.box(0, h * 0.36, 84 * u, 1 * u, { fill: C.dim });
  }
}

/** A screenshot of a view. */
export function shot(p: Pen, x: number, y: number, w: number, kind: number, look: { a?: number; scale?: number; edge?: number } = {}): void {
  p.group({ x, y, a: look.a, scale: look.scale }, () => {
    p.box(0, 0, w, w * 0.64, { r: 5, fill: C.panel, edge: look.edge ?? C.dim });
    view(p, kind, w * 0.86, w * 0.54);
  });
}
