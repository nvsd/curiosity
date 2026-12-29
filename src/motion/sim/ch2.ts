import { clamp, lerp } from "doomed";
import { INK } from "../primitives";
import { drawAgentDot, drawCurve, drawPill, drawRing, type SimCtx } from "../sim-core";

/** Ch 2.1 — A single stuck SVG beam shatters against a barrier, then fans out 20 parallel lenses converging into 3 winners. */
export function simWideFanout(c: SimCtx): void {
  const { shapes, w, h, cx, cy, atMs } = c;
  const originX = w * 0.16;
  const wallX = w * 0.5;
  const targetX = w * 0.85;

  const tFan = c.cue("twenty", 0.34);
  const tConverge = c.cue("converge", 0.66);

  const fanP = c.prog(tFan, 900);
  const convP = c.prog(tConverge, 850);

  shapes.push(
    { circle: true, x: originX, y: cy, radius: 18, color: INK.card, border: INK.accent, borderWidth: 1.5 },
    { x: originX, y: cy + 28, text: "PROBLEM", size: "xs", color: INK.muted, mono: true, align: "center" },
  );

  if (fanP < 0.85) {
    const a = 1 - fanP;
    const jitter = Math.sin(atMs / 65) * 6;
    shapes.push(
      { points: [originX + 20, cy, wallX - 8, cy + jitter], stroke: 2, color: INK.danger, alpha: 0.85 * a },
      { box: true, x: wallX - 3, y: cy - 58, width: 6, height: 116, radius: 3, color: INK.danger, alpha: 0.7 * a },
      { x: wallX, y: cy - 76, text: "RAW SVG WALL (DRIFT & CLIPPING)", size: "xs", color: INK.danger, mono: true, align: "center", alpha: a },
    );
    drawAgentDot(shapes, lerp(originX + 24, wallX - 14, ((atMs / 700) % 1 + 1) % 1), cy + jitter * 0.5, INK.danger, 5, a);
  }

  if (fanP > 0.05) {
    const winners = new Set([2, 7, 14]);
    const fanR = Math.min(w * 0.28, h * 0.31);
    for (let i = 0; i < 20; i++) {
      const ang = lerp(-1.12, 1.12, i / 19);
      const isWinner = winners.has(i);
      const rayColor = isWinner ? INK.accent : i < 10 ? INK.warning : INK.info;
      const rayAlpha = isWinner ? 0.95 : lerp(0.55, 0.1, convP);
      const rx = originX + Math.cos(ang) * fanR * fanP;
      const ry = cy + Math.sin(ang) * fanR * fanP;

      shapes.push(
        { points: [originX + 18, cy, rx, ry], stroke: isWinner ? 2 : 1.1, color: rayColor, alpha: rayAlpha * fanP },
        { circle: true, x: rx, y: ry, radius: isWinner ? 4.5 : 2.5, color: rayColor, alpha: rayAlpha * fanP },
      );

      if (isWinner && convP > 0.03) {
        drawCurve(shapes, rx, ry, (rx + targetX) / 2, ry * 0.7 + cy * 0.3, targetX - 28, cy, { color: INK.success, stroke: 2.2, alpha: 0.9 * convP, maxU: convP });
      }
    }

    shapes.push(
      { x: originX + fanR * 0.65, y: Math.max(44, cy - fanR - 18), text: "10 PRACTICAL / INDUSTRY LENSES", size: "xs", color: INK.warning, mono: true, align: "center", alpha: fanP * (1 - convP * 0.4) },
      { x: originX + fanR * 0.65, y: Math.min(h - 22, cy + fanR + 10), text: "10 ACADEMIC / THEORY LENSES", size: "xs", color: INK.info, mono: true, align: "center", alpha: fanP * (1 - convP * 0.4) },
    );
  }

  if (convP > 0.25) {
    drawRing(shapes, targetX, cy, 34, convP, INK.success, 2.5, convP);
    shapes.push(
      { circle: true, x: targetX, y: cy, radius: 28, color: INK.cardActive, border: INK.success, borderWidth: 1.5, alpha: convP },
      { x: targetX, y: cy - 6, text: "ENGINE", size: "xs", color: INK.success, mono: true, bold: true, align: "center", alpha: convP },
    );
    drawPill(shapes, targetX, cy + 52, "CONSISTENT 120FPS", { color: INK.success, border: INK.success, alpha: convP, w: 150 });
  }
}

/** Ch 2.2 — A tangled 8-node architecture sheds bloated pieces one by one as latency drops from 48s to 4s. */
export function simPlanPruning(c: SimCtx): void {
  const { shapes, w, h, cx, cy } = c;
  const cut1 = c.prog(c.cue("alternatives", 0.32), 600);
  const cut2 = c.prog(c.cue("dropping", 0.56), 600);
  const cleanP = c.prog(c.cue("clean", 0.78), 600);

  const core = [
    { x: cx - w * 0.22, y: cy, label: "Research" },
    { x: cx, y: cy, label: "Engine" },
    { x: cx + w * 0.22, y: cy, label: "Voice" },
  ];
  const bloat = [
    { x: cx - w * 0.16, y: cy - h * 0.26, label: "3 Servers", cut: cut1 },
    { x: cx + w * 0.14, y: cy - h * 0.26, label: "Image Gen", cut: cut1 },
    { x: cx - w * 0.28, y: cy + h * 0.24, label: "Auth Proxy", cut: cut2 },
    { x: cx, y: cy + h * 0.26, label: "SVG Retry", cut: cut2 },
    { x: cx + w * 0.26, y: cy + h * 0.22, label: "Cache Bus", cut: cut2 },
  ];

  for (const b of bloat) {
    const alive = 1 - b.cut;
    if (alive <= 0.02) continue;
    shapes.push(
      { points: [b.x, b.y, cx, cy], stroke: 1.2, color: INK.danger, alpha: 0.45 * alive },
      { box: true, x: b.x - 46, y: b.y - 14, width: 92, height: 28, radius: 6, color: INK.card, border: INK.danger, borderWidth: 1, alpha: alive },
      { x: b.x, y: b.y - 6, text: b.label, size: "xs", color: INK.muted, mono: true, align: "center", alpha: alive },
    );
  }

  for (let i = 0; i < core.length - 1; i++) {
    shapes.push({ points: [core[i]!.x + 48, core[i]!.y, core[i + 1]!.x - 48, core[i + 1]!.y], stroke: 2, color: cleanP > 0.3 ? INK.success : INK.borderStrong });
  }

  core.forEach((n, idx) => {
    const col = cleanP > 0.3 ? (idx === 1 ? INK.accent : INK.success) : INK.info;
    shapes.push(
      { box: true, x: n.x - 48, y: n.y - 20, width: 96, height: 40, radius: 8, color: INK.cardActive, border: col, borderWidth: 1.5 },
      { x: n.x, y: n.y - 7, text: n.label, size: "sm", color: INK.text, bold: true, align: "center" },
    );
  });

  const latSec = Math.round(lerp(48, 4, clamp((cut1 + cut2 + cleanP) / 2.6, 0, 1)));
  const barW = Math.min(340, w * 0.5);
  const bx = cx - barW / 2;
  const by = h - 42;
  shapes.push(
    { x: bx, y: by - 16, text: "BUILD LATENCY", size: "xs", color: INK.muted, mono: true },
    { x: bx + barW, y: by - 16, text: `${latSec}s`, size: "xs", color: latSec <= 8 ? INK.success : INK.danger, mono: true, bold: true, align: "end" },
    { box: true, x: bx, y: by, width: barW, height: 8, radius: 4, color: INK.card, border: INK.border, borderWidth: 1 },
    { box: true, x: bx + 1, y: by + 1, width: Math.max(8, (barW - 2) * (latSec / 48)), height: 6, radius: 3, color: latSec <= 8 ? INK.success : INK.danger },
  );
}
