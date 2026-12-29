import { clamp, lerp } from "doomed";
import { INK } from "../primitives";
import { drawCurve, drawPill, drawRing, quadPt, type SimCtx } from "../sim-core";

/** Ch 6.1 — Real BWF 24-hour stretch: change cards fly onto `main`, filling the verification ring with proof. */
export function simBwfGitRiver(c: SimCtx): void {
  const { shapes, w, h, cy } = c;
  const mainY = cy + h * 0.18;
  const ringX = w * 0.78;
  const startX = w * 0.1;

  const iterP = c.prog(c.cue("mockup", 0.25), 900);
  const proofP = c.prog(c.cue("proof", 0.55), 800);
  const mergeP = c.prog(Math.min(c.cue("merge", 0.8), Math.round(c.durMs * 0.8)), 700);

  shapes.push(
    { points: [startX, mainY, ringX - 38, mainY], stroke: 3, color: INK.success, alpha: 0.75 },
    { x: startX, y: mainY + 14, text: "MAIN BRANCH", size: "xs", color: INK.success, mono: true, bold: true },
  );

  drawRing(shapes, ringX, mainY, 34, 1, INK.borderStrong, 2.5, 0.7);
  drawRing(shapes, ringX, mainY, 34, clamp(proofP * 0.75 + mergeP * 0.25, 0, 1), INK.success, 3.2, 1);
  shapes.push({ x: ringX, y: mainY - 6, text: mergeP > 0.6 ? "MERGED" : "MAIN", size: "xs", color: INK.success, mono: true, bold: true, align: "center" });

  const cards = [
    { label: "Mockup Window", p: clamp(iterP * 1.6, 0, 1), sx: w * 0.14, sy: cy - h * 0.22, col: INK.info },
    { label: "Flying Cards", p: clamp(iterP * 1.4 - 0.35, 0, 1), sx: w * 0.32, sy: cy - h * 0.26, col: INK.warning },
    { label: "Ring Checks", p: clamp(proofP * 1.3, 0, 1), sx: w * 0.5, sy: cy - h * 0.22, col: INK.accent },
    { label: "4 Proof Shots", p: mergeP, sx: w * 0.66, sy: cy - h * 0.2, col: INK.success },
  ];

  cards.forEach((card, i) => {
    const landX = lerp(startX + 54, ringX - 102, i / 3);
    const flight = clamp(card.p, 0, 1);
    const pt = quadPt(card.sx, card.sy, (card.sx + landX) / 2, card.sy - 26, landX, mainY, flight);
    drawCurve(shapes, card.sx, card.sy, (card.sx + landX) / 2, card.sy - 26, landX, mainY, { color: card.col, stroke: 1.2, alpha: 0.35, maxU: flight });
    if (flight > 0.92) shapes.push({ circle: true, x: landX, y: mainY, radius: 6, color: INK.success });
    drawPill(shapes, pt.x, pt.y - (flight > 0.92 ? 22 : 0), card.label, { color: flight > 0.92 ? INK.success : card.col, border: flight > 0.92 ? INK.success : card.col, w: 118 });
  });
}

/** Ch 6.2 — FG-Coach replay timeline unclogs from a Solo 4/5 Gate into an Autonomous Replay Harness + Impeccable UI. */
export function simFgCoachLoop(c: SimCtx): void {
  const { shapes, w, h, cy, atMs } = c;
  const railY = cy + h * 0.14;
  const leftX = w * 0.1;
  const gateX = w * 0.52;
  const rightX = w * 0.88;

  const styleP = c.prog(c.cue("impeccable", 0.36), 600);
  const unlockP = c.prog(c.cue("unlock", 0.58), 750);
  const overP = c.prog(c.cue("oversight", 0.8), 600);

  shapes.push(
    { box: true, x: leftX, y: railY - 3, width: rightX - leftX, height: 6, radius: 3, color: INK.card, border: INK.borderStrong, borderWidth: 1 },
    { x: leftX, y: railY + 14, text: "FG-COACH REPLAY TIMELINE", size: "xs", color: INK.accent, mono: true, bold: true },
  );

  for (let i = 0; i < 5; i++) {
    const u = unlockP > 0.3 ? ((atMs / 2400 + i / 5) % 1 + 1) % 1 : clamp(0.08 + i * 0.085, 0, 0.44);
    const bx = lerp(leftX + 12, rightX - 44, u);
    const verified = u > 0.54;
    shapes.push({ box: true, x: bx, y: railY - 12, width: 34, height: 24, radius: 5, color: verified ? INK.success : INK.info, alpha: verified ? 0.9 : 0.7 });
  }

  const gateColor = unlockP > 0.4 ? INK.success : INK.danger;
  shapes.push(
    { box: true, x: gateX - 78, y: cy - h * 0.22, width: 156, height: 54, radius: 8, color: INK.cardActive, border: gateColor, borderWidth: 1.8 },
    { x: gateX, y: cy - h * 0.22 + 12, text: unlockP > 0.4 ? "REPLAY HARNESS" : "SOLO 4/5 GATE", size: "xs", color: gateColor, mono: true, bold: true, align: "center" },
    { x: gateX, y: cy - h * 0.22 + 30, text: unlockP > 0.4 ? "Auto-runs & films clips" : "1 manual 8s clip", size: "xs", color: INK.muted, align: "center" },
  );

  const cardX = w * 0.22;
  const cardY = cy - h * 0.22;
  shapes.push(
    { box: true, x: cardX - 76, y: cardY, width: 152, height: 54, radius: styleP > 0.4 ? 8 : 3, color: styleP > 0.4 ? INK.cardActive : INK.card, border: styleP > 0.4 ? INK.accent : INK.borderStrong, borderWidth: styleP > 0.4 ? 1.5 : 1 },
    { x: cardX, y: cardY + 12, text: styleP > 0.4 ? "IMPECCABLE UI" : "AI SLOP UI", size: "xs", color: styleP > 0.4 ? INK.accent : INK.muted, mono: true, bold: true, align: "center" },
    { x: cardX, y: cardY + 30, text: styleP > 0.4 ? "Clean timeline focus" : "Generic card clutter", size: "xs", color: INK.muted, align: "center" },
  );

  if (overP > 0.1 || unlockP > 0.4) {
    drawPill(shapes, rightX - 44, cy - h * 0.15, "FAST OVERSIGHT", { color: INK.success, border: INK.success, alpha: clamp(Math.max(overP, (unlockP - 0.4) * 1.4), 0, 1), w: 132 });
  }
}
