import { lerp } from "doomed";
import { INK } from "../primitives";
import { drawAgentDot, drawCurve, drawMiniWindow, drawPill, quadPt, type SimCtx } from "../sim-core";

/** Ch 3.1 — Multi-model OpenCode switchboard splitting work between Gemini (perf/systems) and Claude Opus (UI/taste). */
export function simModelRouter(c: SimCtx): void {
  const { shapes, w, h, cy, atMs } = c;
  const inX = w * 0.14;
  const switchX = w * 0.42;
  const modelX = w * 0.68;
  const outX = w * 0.88;
  const topY = cy - h * 0.22;
  const botY = cy + h * 0.22;

  const splitP = c.prog(c.cue("gemini", 0.34), 700);
  const claudeP = c.prog(c.cue("claude", 0.58), 650);

  shapes.push({ points: [inX, cy, switchX - 48, cy], stroke: 1.8, color: INK.borderStrong });

  if (splitP < 0.9) {
    const a = 1 - splitP;
    shapes.push({ points: [switchX + 48, cy, outX - 64, cy], stroke: 2, color: INK.borderStrong, alpha: a });
    for (let i = 0; i < 3; i++) {
      const u = ((atMs / 2200 + i / 3) % 1 + 1) % 1;
      drawAgentDot(shapes, lerp(inX, outX - 66, u), cy, INK.neutral, 6, a);
    }
    drawPill(shapes, outX - 6, cy, "GENERIC SLOP", { color: INK.muted, border: INK.borderStrong, alpha: a, w: 112 });
  }

  shapes.push(
    { box: true, x: switchX - 46, y: cy - 22, width: 92, height: 44, radius: 8, color: INK.cardActive, border: splitP > 0.3 ? INK.accent : INK.borderStrong, borderWidth: 1.5 },
    { x: switchX, y: cy - 7, text: splitP > 0.3 ? "OPENCODE" : "1 MODEL", size: "xs", color: splitP > 0.3 ? INK.accent : INK.muted, mono: true, bold: true, align: "center" },
  );

  if (splitP > 0.05) {
    drawCurve(shapes, switchX + 46, cy - 6, switchX + 95, topY, modelX - 58, topY, { color: INK.info, stroke: 2.2, alpha: splitP, maxU: splitP });
    shapes.push(
      { box: true, x: modelX - 56, y: topY - 22, width: 112, height: 44, radius: 8, color: INK.cardActive, border: INK.info, borderWidth: 1.5, alpha: splitP },
      { x: modelX, y: topY - 12, text: "GEMINI", size: "xs", color: INK.info, mono: true, bold: true, align: "center", alpha: splitP },
      { x: modelX, y: topY + 4, text: "Perf & Systems", size: "xs", color: INK.muted, align: "center", alpha: splitP },
      { points: [modelX + 58, topY, outX - 58, topY], stroke: 2, color: INK.info, alpha: splitP },
    );
    const uFast = ((atMs / 950) % 1 + 1) % 1;
    const pTop = uFast < 0.5
      ? quadPt(switchX + 46, cy - 6, switchX + 95, topY, modelX - 58, topY, uFast * 2)
      : { x: lerp(modelX + 58, outX - 58, (uFast - 0.5) * 2), y: topY };
    drawAgentDot(shapes, pTop.x, pTop.y, INK.info, 6.5, splitP);
    drawPill(shapes, outX, topY, "FAST ENGINE", { color: INK.info, border: INK.info, alpha: splitP, w: 108 });

    const cVis = Math.max(splitP * 0.4, claudeP);
    drawCurve(shapes, switchX + 46, cy + 6, switchX + 95, botY, modelX - 58, botY, { color: INK.accent, stroke: 2.2, alpha: cVis, maxU: cVis });
    shapes.push(
      { box: true, x: modelX - 56, y: botY - 22, width: 112, height: 44, radius: 8, color: INK.cardActive, border: INK.accent, borderWidth: 1.5, alpha: cVis },
      { x: modelX, y: botY - 12, text: "CLAUDE OPUS", size: "xs", color: INK.accent, mono: true, bold: true, align: "center", alpha: cVis },
      { x: modelX, y: botY + 4, text: "UI & Taste", size: "xs", color: INK.muted, align: "center", alpha: cVis },
      { points: [modelX + 58, botY, outX - 58, botY], stroke: 2, color: INK.accent, alpha: cVis },
    );
    const uDes = ((atMs / 1350 + 0.3) % 1 + 1) % 1;
    const pBot = uDes < 0.5
      ? quadPt(switchX + 46, cy + 6, switchX + 95, botY, modelX - 58, botY, uDes * 2)
      : { x: lerp(modelX + 58, outX - 58, (uDes - 0.5) * 2), y: botY };
    drawAgentDot(shapes, pBot.x, pBot.y, INK.accent, 6.5, cVis);
    drawPill(shapes, outX, botY, "CRAFTED UI", { color: INK.accent, border: INK.accent, alpha: cVis, w: 108 });
  }
}

/** Ch 3.2 — Rigid pixel specs dissolve into 4 clean feature chips that morph Wireframe -> Mockup -> Full-Bleed Screen, deleting the mockup scaffold. */
export function simMockupMorph(c: SimCtx): void {
  const { shapes, w, cx, cy } = c;
  const featP = c.prog(c.cue("feature", 0.24), 600);
  const mockP = c.prog(c.cue("mockup", 0.48), 650);
  const iterP = c.prog(c.cue("iterate", 0.68), 650);
  const shipP = c.prog(c.cue("deleted", 0.84), 600);

  const leftX = w * 0.2;
  if (featP < 0.7) {
    const cageA = 1 - featP;
    shapes.push(
      { box: true, x: leftX - 78, y: cy - 72, width: 156, height: 144, radius: 6, color: INK.card, border: INK.danger, borderWidth: 1.2, alpha: cageA },
      { x: leftX, y: cy - 54, text: "RIGID SPEC", size: "xs", color: INK.danger, mono: true, bold: true, align: "center", alpha: cageA },
      { x: leftX, y: cy - 30, text: "pad: 14px, rad: 8", size: "xs", color: INK.muted, mono: true, align: "center", alpha: cageA },
      { x: leftX, y: cy - 12, text: "font: 12px mono", size: "xs", color: INK.muted, mono: true, align: "center", alpha: cageA },
      { x: leftX, y: cy + 6, text: "shadow: lg #1b1e", size: "xs", color: INK.muted, mono: true, align: "center", alpha: cageA },
    );
  }
  if (featP > 0.1) {
    ["Library", "Live Trace", "Full Stage", "Subtitles"].forEach((chip, i) => {
      drawPill(shapes, leftX, cy - 54 + i * 36, chip, { color: INK.info, border: INK.info, alpha: featP * (1 - shipP * 0.4), w: 124 });
    });
  }

  const winW = lerp(240, 340, iterP);
  const winH = lerp(170, 210, iterP);
  const winX = cx + w * 0.14 - winW / 2;
  const winY = cy - winH / 2;
  const title = shipP > 0.4 ? "Real Shipped Screen" : iterP > 0.4 ? "Mockup v2 (Full-Bleed)" : mockP > 0.3 ? "Mockup v1" : "Wireframe";

  drawMiniWindow(shapes, winX, winY, winW, winH, title, { border: shipP > 0.4 ? INK.success : iterP > 0.4 ? INK.accent : INK.borderStrong, alpha: Math.max(0.2, featP) });

  const sideW = lerp(64, 0, iterP);
  if (sideW > 4) {
    shapes.push({ box: true, x: winX + 12, y: winY + 38, width: sideW, height: winH - 52, radius: 5, color: INK.bg, border: INK.border, borderWidth: 1, alpha: mockP });
  }
  const stageX = winX + 12 + (sideW > 4 ? sideW + 8 : 0);
  const stageW = winW - 24 - (sideW > 4 ? sideW + 8 : 0);
  shapes.push(
    { box: true, x: stageX, y: winY + 38, width: stageW, height: winH - 78, radius: 6, color: INK.bg, border: iterP > 0.4 ? INK.accent : INK.border, borderWidth: 1.2, alpha: Math.max(0.25, mockP) },
    { box: true, x: winX + winW * 0.2, y: winY + winH - 26, width: winW * 0.6, height: 8, radius: 4, color: INK.text, alpha: 0.7 * mockP },
  );

  if (mockP > 0.2) {
    drawPill(shapes, winX + winW / 2, lerp(winY + winH + 22, winY + winH + 54, shipP), shipP > 0.5 ? "mockup.tsx DELETED" : "mockup.tsx (DRAFT)", {
      color: shipP > 0.5 ? INK.success : INK.warning,
      border: shipP > 0.5 ? INK.success : INK.warning,
      alpha: mockP * lerp(1, 0.75, shipP),
      w: 174,
    });
  }
}
