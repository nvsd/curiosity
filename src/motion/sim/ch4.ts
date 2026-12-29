import { clamp, lerp } from "doomed";
import { INK } from "../primitives";
import { drawCursor, drawMiniWindow, drawPill, type SimCtx } from "../sim-core";

/** Ch 4.1 — Login wall blocks an agent until Dev Auth Bypass & CLI/MCP doors open and the agent drives the app itself. */
export function simAgentDoorway(c: SimCtx): void {
  const { shapes, w, cy, atMs } = c;
  const openP = c.prog(c.cue("login", 0.38), 700);
  const toolsP = c.prog(c.cue("tools", 0.62), 700);

  const appX = w * 0.72;
  const appW = 190;
  const appH = 160;
  const wallX = w * 0.44;
  const gapHalf = lerp(0, 62, openP);

  drawMiniWindow(shapes, appX - appW / 2, cy - appH / 2, appW, appH, "Your Local App", { border: toolsP > 0.4 ? INK.success : INK.borderStrong });

  const topSegH = Math.max(0, 86 - gapHalf);
  if (topSegH > 4) {
    shapes.push(
      { box: true, x: wallX - 4, y: cy - 86, width: 8, height: topSegH, radius: 4, color: INK.danger, alpha: 0.85 },
      { box: true, x: wallX - 4, y: cy + gapHalf, width: 8, height: topSegH, radius: 4, color: INK.danger, alpha: 0.85 },
    );
  }
  if (openP < 0.5) {
    drawPill(shapes, wallX, cy, "LOGIN WALL", { color: INK.danger, border: INK.danger, alpha: 1 - openP * 2, w: 108 });
  } else {
    drawPill(shapes, wallX, cy - 76, "DEV AUTH BYPASS", { color: INK.success, border: INK.success, alpha: (openP - 0.5) * 2, w: 142 });
  }

  const curX = lerp(w * 0.22 + Math.sin(atMs / 240) * 18, appX - 24, openP);
  const curY = cy + (openP > 0.6 ? Math.sin(atMs / 350) * 24 : 0);
  drawCursor(shapes, curX, curY, toolsP > 0.2 ? (atMs / 900) % 1 : 0);

  ["bwf login", "open local", "snapshot", "verify"].forEach((cmd, i) => {
    const p = clamp(toolsP * 4 - i * 0.65, 0, 1);
    if (p <= 0.02) return;
    shapes.push({ x: appX - appW / 2 + 16, y: cy - appH / 2 + 42 + i * 26, text: `$ ${cmd}`, size: "xs", color: i === 3 ? INK.success : INK.info, mono: true, bold: i === 3, alpha: p });
  });
}

/** Ch 4.2 — Live filming harness stepping through 4 desktop views and snapping 4 verified proof shots onto a git commit. */
export function simFilmHarness(c: SimCtx): void {
  const { shapes, w, cx, cy } = c;
  const tStart = c.cue("film", 0.22);
  const tAttach = c.cue("attach", 0.74);
  const runP = c.between(tStart, tAttach);
  const attachP = c.prog(tAttach, 600);

  const winW = Math.min(340, w * 0.46);
  const winH = 166;
  const winX = cx - winW / 2;
  const winY = cy - winH / 2 - 36;

  const stepIdx = Math.min(3, Math.floor(runP * 4));
  const stepFrac = (runP * 4) % 1;
  const targets = [
    { label: "Chat", x: winX + 46, y: winY + 56 },
    { label: "Issues", x: winX + 46, y: winY + 86 },
    { label: "Changes", x: winX + 46, y: winY + 116 },
    { label: "Run Detail", x: winX + 205, y: winY + 96 },
  ];

  const cur = targets[stepIdx]!;
  const flash = runP > 0.02 && runP < 0.99 && stepFrac > 0.55 && stepFrac < 0.8 ? 1 : 0;

  drawMiniWindow(shapes, winX, winY, winW, winH, "script/film.ts — Live App", { border: attachP > 0.4 ? INK.success : INK.accent, flash });

  targets.slice(0, 3).forEach((t, i) => {
    const active = i === Math.min(2, stepIdx);
    shapes.push(
      { box: true, x: winX + 12, y: t.y - 11, width: 76, height: 22, radius: 5, color: active ? INK.cardActive : INK.bg, border: active ? INK.accent : INK.border, borderWidth: 1 },
      { x: winX + 20, y: t.y - 5, text: t.label, size: "xs", color: active ? INK.text : INK.muted },
    );
  });
  shapes.push(
    { box: true, x: winX + 98, y: winY + 40, width: winW - 112, height: winH - 54, radius: 6, color: INK.bg, border: INK.border, borderWidth: 1 },
    { x: winX + 110, y: winY + 54, text: `${cur.label} View`, size: "sm", color: INK.text, bold: true },
    { box: true, x: winX + 110, y: winY + 80, width: winW - 148, height: 10, radius: 4, color: INK.info, alpha: 0.45 },
    { box: true, x: winX + 110, y: winY + 100, width: winW - 180, height: 10, radius: 4, color: INK.success, alpha: 0.45 },
  );

  drawPill(shapes, winX + winW - 38, winY + 13, "● REC", { color: INK.accent, border: INK.accent, w: 62 });
  if (runP > 0.01) drawCursor(shapes, cur.x, cur.y, clamp((stepFrac - 0.35) / 0.4, 0, 1));

  const stripY = winY + winH + 46;
  const thumbW = 104;
  const thumbGap = 14;
  const startTX = cx - (thumbW * 4 + thumbGap * 3) / 2;

  targets.forEach((t, i) => {
    const captured = runP * 4 > i + 0.6;
    const tx = startTX + i * (thumbW + thumbGap);
    shapes.push(
      { box: true, x: tx, y: stripY - 22, width: thumbW, height: 44, radius: 6, color: captured ? INK.cardActive : INK.card, border: captured ? INK.success : INK.border, borderWidth: captured ? 1.5 : 1, alpha: captured ? 1 : 0.35 },
      { x: tx + thumbW / 2, y: stripY - 7, text: captured ? `✓ ${t.label}` : t.label, size: "xs", color: captured ? INK.success : INK.muted, mono: true, align: "center", alpha: captured ? 1 : 0.4 },
    );
  });

  if (attachP > 0.1) {
    drawPill(shapes, cx, stripY + 38, "COMMIT ea861b0f0 · 4 SIGNED-IN PROOFS", { color: INK.success, border: INK.success, alpha: attachP, w: 310 });
  }
}
