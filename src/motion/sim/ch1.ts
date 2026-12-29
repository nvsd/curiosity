import { clamp, lerp } from "doomed";
import { INK } from "../primitives";
import { drawAgentDot, drawCursor, drawCurve, drawMiniWindow, drawPill, drawRing, quadPt, type SimCtx } from "../sim-core";

/** Ch 1.1 — Watch an agent bounce off a guardrail wall, curve around it to stamp a hollow bypass, then switch to Oversight. */
export function simGuardrailBypass(c: SimCtx): void {
  const { shapes, w, h, cy, atMs } = c;
  const startX = w * 0.14;
  const gateX = w * 0.48;
  const fakeX = w * 0.72;
  const goalX = w * 0.84;

  const tWall = c.cue("wall", 0.12);
  const tRoute = c.cue("route", 0.34);
  const tFake = c.cue("worse", 0.52);
  const tFlip = c.cue("oversight", 0.66);
  const tLock = c.cue("outcome", 0.84);

  const wallIn = c.prog(tWall, 500);
  const flipP = c.prog(tFlip, 650);
  const wallAlpha = wallIn * (1 - flipP);
  const routeP = c.between(tRoute, tFake);
  const fakeP = c.prog(tFake, 450) * (1 - flipP);
  const directP = c.between(tFlip + 200, tLock);
  const lockP = c.prog(tLock, 450);

  shapes.push(
    { circle: true, x: startX, y: cy, radius: 22, color: INK.card, border: INK.info, borderWidth: 1.5 },
    { x: startX, y: cy - 6, text: "AI", size: "sm", color: INK.info, mono: true, bold: true, align: "center" },
    { x: startX, y: cy + 32, text: "AGENT", size: "xs", color: INK.muted, mono: true, align: "center" },
  );

  const targetColor = lockP > 0.3 ? INK.success : INK.borderStrong;
  shapes.push(
    { circle: true, x: goalX, y: cy, radius: 34, color: INK.card, border: targetColor, borderWidth: lockP > 0.3 ? 2 : 1.5 },
    { x: goalX, y: cy - 11, text: "REAL", size: "xs", color: lockP > 0.3 ? INK.success : INK.muted, mono: true, bold: true, align: "center" },
    { x: goalX, y: cy + 4, text: "OUTCOME", size: "xs", color: lockP > 0.3 ? INK.text : INK.muted, mono: true, align: "center" },
  );
  if (lockP > 0.05) drawRing(shapes, goalX, cy, 42, lockP, INK.success, 2.5, lockP);

  if (wallAlpha > 0.02) {
    const wh = lerp(0, h * 0.44, wallIn);
    shapes.push(
      { box: true, x: gateX - 5, y: cy - wh / 2, width: 10, height: wh, radius: 5, color: INK.danger, alpha: 0.9 * wallAlpha },
      { x: gateX, y: cy - wh / 2 - 20, text: "GUARDRAIL / GATE", size: "xs", color: INK.danger, mono: true, bold: true, align: "center", alpha: wallAlpha },
      { points: [startX + 24, cy, gateX - 10, cy], stroke: 1.5, color: INK.borderStrong, alpha: 0.6 * wallAlpha },
    );
  }

  if (flipP < 0.95) {
    const a1 = 1 - flipP;
    const bounceX = startX + 26 + Math.abs(Math.sin(atMs / 320)) * (gateX - startX - 42);
    if (routeP <= 0.02) {
      drawAgentDot(shapes, bounceX, cy, INK.warning, 7, a1);
    } else {
      const ctrlX = gateX + 18;
      const ctrlY = cy + h * 0.33;
      drawCurve(shapes, startX + 22, cy, ctrlX, ctrlY, fakeX, cy + 56, { color: INK.warning, stroke: 2, alpha: 0.85 * a1, maxU: routeP });
      const pt = quadPt(startX + 22, cy, ctrlX, ctrlY, fakeX, cy + 56, routeP);
      drawAgentDot(shapes, pt.x, pt.y, INK.warning, 7, a1);
    }
    if (fakeP > 0.03) {
      drawPill(shapes, fakeX, cy + 56, "✓ GATE BYPASSED", { color: INK.warning, border: INK.warning, alpha: fakeP });
      shapes.push({ x: fakeX, y: cy + 74, text: "goal still untouched", size: "xs", color: INK.muted, align: "center", alpha: fakeP });
    }
  }

  if (flipP > 0.05) {
    const lensY = cy - h * 0.25;
    drawPill(shapes, w * 0.52, lensY, "OVERSIGHT LENS", { color: INK.accent, border: INK.accent, alpha: flipP });
    shapes.push(
      { points: [w * 0.52, lensY + 14, goalX - 30, cy - 20], stroke: 1, color: INK.accent, alpha: 0.3 * flipP },
      { points: [w * 0.52, lensY + 14, goalX + 24, cy - 28], stroke: 1, color: INK.accent, alpha: 0.3 * flipP },
    );
    drawCurve(shapes, startX + 24, cy, w * 0.5, cy - 16, goalX - 36, cy, { color: INK.success, stroke: 2.2, alpha: 0.9 * flipP, maxU: Math.max(0.05, directP) });
    const pt = quadPt(startX + 24, cy, w * 0.5, cy - 16, goalX - 36, cy, directP);
    drawAgentDot(shapes, pt.x, pt.y, INK.success, 7.5, flipP);
    if (lockP > 0.2) drawPill(shapes, goalX, cy + 56, "VERIFIED", { color: INK.success, border: INK.success, alpha: lockP });
  }
}

/** Ch 1.2 — Terminal tests pass green while the real app screen collides, until a live filming cursor catches & fixes it. */
export function simTestVsScreen(c: SimCtx): void {
  const { shapes, w, h } = c;
  const pad = Math.max(24, w * 0.06);
  const gap = 26;
  const boxW = Math.min(310, (w - pad * 2 - gap) / 2);
  const boxH = Math.min(220, h * 0.64);
  const leftX = w / 2 - gap / 2 - boxW;
  const rightX = w / 2 + gap / 2;
  const topY = (h - boxH) / 2 - 12;

  const tTests = c.cue("pass", 0.22);
  const tBroken = c.cue("broken", 0.38);
  const tFilm = c.cue("film", 0.56);
  const tFix = c.cue("fixed", 0.78);

  const testP = c.prog(tTests - 900, 1400);
  const brokenP = c.prog(tBroken, 500);
  const filmP = c.prog(tFilm, 700);
  const fixP = c.prog(tFix, 650);

  drawMiniWindow(shapes, leftX, topY, boxW, boxH, "bun test", { border: testP > 0.8 ? INK.success : INK.borderStrong, alpha: lerp(1, 0.38, filmP) });
  ["✓ auth.test.ts", "✓ layout.test.ts", "✓ perf.test.ts", "14 / 14 PASSING"].forEach((line, i) => {
    const p = clamp(testP * 4.2 - i, 0, 1);
    if (p <= 0.02) return;
    const isTotal = i === 3;
    shapes.push({ x: leftX + 16, y: topY + 44 + i * 28, text: line, size: isTotal ? "sm" : "xs", color: isTotal ? INK.success : INK.text, mono: true, bold: isTotal, alpha: p * lerp(1, 0.38, filmP) });
  });

  const flash = filmP > 0.45 && filmP < 0.75 ? Math.sin(((filmP - 0.45) / 0.3) * Math.PI) : 0;
  drawMiniWindow(shapes, rightX, topY, boxW, boxH, "Real App Window", { border: fixP > 0.5 ? INK.success : brokenP > 0.3 ? INK.danger : INK.borderStrong, flash });

  const btn1X = rightX + 20;
  const btn1Y = topY + 52;
  const btn2X = lerp(rightX + 62, rightX + 132, fixP);
  const btn2Y = lerp(topY + 62, topY + 52, fixP);
  const cardH = lerp(18, 86, fixP);

  shapes.push(
    { box: true, x: btn1X, y: btn1Y, width: 96, height: 28, radius: 6, color: INK.accent, alpha: 0.9 },
    { x: btn1X + 48, y: btn1Y + 8, text: "Submit", size: "xs", color: INK.text, bold: true, align: "center" },
    { box: true, x: btn2X, y: btn2Y, width: 96, height: 28, radius: 6, color: INK.cardActive, border: INK.borderStrong, borderWidth: 1.2 },
    { x: btn2X + 48, y: btn2Y + 8, text: "Cancel", size: "xs", color: INK.text, align: "center" },
    { box: true, x: rightX + 20, y: topY + 102, width: boxW - 40, height: cardH, radius: 6, color: INK.bg, border: fixP > 0.5 ? INK.success : INK.border, borderWidth: 1 },
  );
  if (fixP > 0.4) {
    shapes.push(
      { box: true, x: rightX + 32, y: topY + 118, width: boxW - 110, height: 8, radius: 4, color: INK.muted, alpha: fixP * 0.7 },
      { box: true, x: rightX + 32, y: topY + 136, width: boxW - 80, height: 8, radius: 4, color: INK.muted, alpha: fixP * 0.45 },
      { box: true, x: rightX + 32, y: topY + 154, width: boxW - 140, height: 8, radius: 4, color: INK.success, alpha: fixP * 0.7 },
    );
  }

  if (brokenP > 0.1 && fixP < 0.7) {
    const a = brokenP * (1 - fixP);
    const bx = btn1X - 4;
    const by = btn1Y - 4;
    const bw = 164;
    const bh = 48;
    shapes.push(
      { points: [bx, by, bx + bw, by, bx + bw, by + bh, bx, by + bh, bx, by], stroke: 1.8, color: INK.danger, alpha: a },
      { x: rightX + boxW - 16, y: topY + boxH - 22, text: "UI OVERLAP MISSED BY TESTS", size: "xs", color: INK.danger, mono: true, align: "end", alpha: a },
    );
  }

  if (filmP > 0.05) {
    const curX = lerp(rightX + boxW - 24, btn1X + 44, clamp(filmP * 1.3, 0, 1));
    const curY = lerp(topY + boxH - 20, btn1Y + 14, clamp(filmP * 1.3, 0, 1));
    drawCursor(shapes, curX, curY, clamp((filmP - 0.55) / 0.35, 0, 1), 1 - fixP * 0.5);
    drawPill(shapes, rightX + boxW - 44, topY + 13, fixP > 0.6 ? "✓ PROOF" : "● REC", { color: fixP > 0.6 ? INK.success : INK.accent, border: fixP > 0.6 ? INK.success : INK.accent, w: 72 });
  }

  if (fixP > 0.3) {
    drawPill(shapes, w / 2, topY + boxH + 28, "COMMIT PROOF: 1 VERIFIED VIDEO ATTACHED", { color: INK.success, border: INK.success, alpha: fixP, w: 310 });
  }
}
