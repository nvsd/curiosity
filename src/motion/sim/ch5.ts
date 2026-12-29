import { lerp } from "doomed";
import { INK } from "../primitives";
import { drawAgentDot, drawPill, drawRing, type SimCtx } from "../sim-core";

/** Ch 5.1 — Axiom telemetry spikes erupt into SLO Burn until diving to the shared root cause clears all 3 anomalies. */
export function simRootCauseTree(c: SimCtx): void {
  const { shapes, w, h, cx, cy, atMs } = c;
  const burnP = c.prog(c.cue("burn", 0.32), 550);
  const rootP = c.prog(c.cue("root", 0.56), 650);
  const clearP = c.prog(Math.min(c.cue("silently", 0.78), Math.round(c.durMs * 0.78)), 650);

  const waveY = cy - h * 0.22;
  const leftX = w * 0.12;
  const rightX = w * 0.88;
  const pts: number[] = [];
  for (let i = 0; i <= 54; i++) {
    const u = i / 54;
    const spike =
      (Math.abs(u - 0.28) < 0.04 ? -28 : 0) +
      (Math.abs(u - 0.52) < 0.04 ? -22 : 0) +
      (Math.abs(u - 0.74) < 0.05 ? -36 * (0.6 + burnP * 0.8) : 0);
    pts.push(lerp(leftX, rightX, u), waveY + (spike + Math.sin(u * 22 + atMs / 240) * 3.5 * (1 - clearP * 0.7)) * (1 - clearP));
  }
  const waveColor = clearP > 0.5 ? INK.success : burnP > 0.4 && rootP < 0.5 ? INK.danger : INK.warning;
  shapes.push(
    { points: pts, stroke: 2.2, color: waveColor },
    { x: leftX, y: waveY - 46, text: "AXIOM TELEMETRY", size: "xs", color: INK.muted, mono: true },
    { x: rightX, y: waveY - 46, text: clearP > 0.5 ? "CALM · 0 SILENT DROPS" : burnP > 0.4 && rootP < 0.5 ? "SLO SUSTAINED BURN" : "3 ANOMALIES", size: "xs", color: waveColor, mono: true, bold: true, align: "end" },
  );

  const symXs = [lerp(leftX, rightX, 0.2), lerp(leftX, rightX, 0.5), lerp(leftX, rightX, 0.8)];
  const symY = cy + 6;
  const rootY = cy + h * 0.26;
  const labels = ["Core Bug", "Silent Warning", "Optional Issue"];

  symXs.forEach((sx, i) => {
    const col = clearP > 0.5 ? INK.success : i === 0 ? INK.warning : INK.danger;
    if (rootP > 0.05) shapes.push({ points: [sx, symY + 14, cx, rootY - 20], stroke: 1.6, color: clearP > 0.5 ? INK.success : INK.accent, alpha: rootP });
    drawPill(shapes, sx, symY, clearP > 0.5 ? `✓ ${labels[i]}` : labels[i]!, { color: col, border: col, w: 124 });
  });

  if (rootP > 0.05) {
    shapes.push(
      { box: true, x: cx - 94, y: rootY - 20, width: 188, height: 40, radius: 8, color: INK.cardActive, border: clearP > 0.5 ? INK.success : INK.accent, borderWidth: 1.8, alpha: rootP },
      { x: cx, y: rootY - 7, text: clearP > 0.5 ? "ROOT CAUSE FIXED" : "DIAGNOSING ROOT CAUSE", size: "xs", color: clearP > 0.5 ? INK.success : INK.accent, mono: true, bold: true, align: "center", alpha: rootP },
    );
  }
}

/** Ch 5.2 — 24h audit ring rescues a dropped merge, prunes dead flags, and shows fast voice-steering nudges. */
export function simDailyRetro(c: SimCtx): void {
  const { shapes, w, h, cx, cy, atMs } = c;
  const auditP = c.prog(c.cue("review", 0.25), 800);
  const rescueP = c.prog(c.cue("merged", 0.5), 700);
  const pruneP = c.prog(c.cue("prune", 0.72), 700);
  const r = Math.min(w * 0.24, h * 0.35);

  drawRing(shapes, cx, cy, r, 1, INK.borderStrong, 2, 0.85);
  drawRing(shapes, cx, cy, r, auditP, INK.accent, 2.5, 0.9);

  const ang = -Math.PI / 2 + auditP * Math.PI * 2;
  shapes.push(
    { points: [cx, cy, cx + Math.cos(ang) * r, cy + Math.sin(ang) * r], stroke: 1.6, color: INK.accent, alpha: 0.75 * auditP },
    { circle: true, x: cx, y: cy, radius: 28, color: INK.cardActive, border: INK.accent, borderWidth: 1.5 },
    { x: cx, y: cy - 6, text: "24H", size: "sm", color: INK.text, mono: true, bold: true, align: "center" },
  );

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + atMs / (pruneP > 0.5 ? 2400 : 4800);
    shapes.push({ circle: true, x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, radius: 5, color: INK.success });
  }

  const dropDist = lerp(r + 56, r, rescueP);
  const dropX = cx + Math.cos(0.45) * dropDist;
  const dropY = cy + Math.sin(0.45) * dropDist;
  drawAgentDot(shapes, dropX, dropY, rescueP > 0.6 ? INK.success : INK.danger, 6);
  drawPill(shapes, dropX + 74, dropY, rescueP > 0.6 ? "RESCUED" : "LOST MERGE", { color: rescueP > 0.6 ? INK.success : INK.danger, border: rescueP > 0.6 ? INK.success : INK.danger, w: 102 });

  const flagAlive = 1 - pruneP;
  if (flagAlive > 0.03) {
    ["FLAG_OLD", "DEAD_REPO", "STALE_Q"].forEach((fl, i) => {
      drawPill(shapes, cx - r - 84, cy - 34 + i * 34, fl, { color: INK.warning, border: INK.warning, alpha: flagAlive, w: 96 });
    });
  } else {
    drawPill(shapes, cx - r - 84, cy, "LOOP PRUNED", { color: INK.success, border: INK.success, alpha: pruneP, w: 112 });
  }

  ['"Too much"', '"Root cause"', '"Land it"'].forEach((p, i) => {
    drawPill(shapes, cx - 120 + i * 120, cy + r + 32, p, { color: INK.info, border: INK.info, alpha: 0.65 + 0.35 * Math.sin(atMs / 350 + i * 1.4), w: 104 });
  });
}
