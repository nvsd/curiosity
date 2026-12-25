import { clamp, type Drawing, lerp } from "doomed";
import type { TimedWord } from "../subtitles";
import type { ContrastScene, FlowScene, TimelineScene } from "./grammar";
import {
  cartoonSpring,
  drawFlowArrow,
  drawModuleCard,
  drawOledChrome,
  OLED,
  resolveCueMs,
  smooth,
  squashStretch,
  toneColor,
  wrapLines,
} from "./primitives";

export function renderFlow(
  shapes: Drawing[],
  scene: FlowScene,
  width: number,
  height: number,
  words: readonly TimedWord[],
  durationMs: number,
  atMs: number,
): void {
  drawOledChrome(shapes, width, height, scene.kicker || "", "FLOW", atMs);

  const n = scene.steps.length;
  const padX = 28;
  const gap = n >= 4 ? 26 : 38;
  const cardW = Math.min(210, Math.floor((width - padX * 2 - gap * (n - 1)) / n));
  const totalW = cardW * n + gap * (n - 1);
  const startX = (width - totalW) / 2;
  const cardH = Math.min(156, Math.round((height - 76) * 0.56));
  const cy = scene.loopLabel ? height * 0.47 : height * 0.54;

  const cues = scene.steps.map((st, idx) => {
    const fallback = idx === 0 ? 0 : Math.round((durationMs * 0.62 * idx) / Math.max(1, n - 1));
    const enterMs = idx === 0 ? 0 : resolveCueMs(words, st.enterOn, fallback);
    const focusMs = st.focusOn ? resolveCueMs(words, st.focusOn, enterMs, enterMs) : enterMs;
    const rejectMs = st.rejectOn ? resolveCueMs(words, st.rejectOn, -1) : -1;
    return { enterMs, focusMs, rejectMs };
  });

  let activeIdx = 0;
  cues.forEach((c, i) => {
    if (atMs >= c.focusMs && (c.rejectMs < 0 || atMs < c.rejectMs)) activeIdx = i;
  });

  for (let i = 0; i < n - 1; i++) {
    const arrowP = smooth(atMs - (cues[i + 1]!.enterMs - 120), 340);
    const x1 = startX + i * (cardW + gap) + cardW + 4;
    const x2 = startX + (i + 1) * (cardW + gap) - 4;
    drawFlowArrow(shapes, x1, cy, x2, cy, arrowP, atMs + i * 260, toneColor(scene.steps[i + 1]?.tone ?? "accent"));
  }

  if (scene.loopLabel && n >= 2) {
    const loopP = smooth(atMs - (cues[n - 1]!.enterMs + 280), 520);
    if (loopP > 0.05) {
      const fromX = startX + (n - 1) * (cardW + gap) + cardW / 2;
      const toX = startX + cardW / 2;
      const baseY = cy + cardH / 2 + 8;
      const dipY = Math.min(height - 26, baseY + 46);
      const labelW = Math.min(220, Math.max(96, scene.loopLabel.length * 7.6 + 24));
      const px = lerp(fromX, toX, ((atMs / 1800) % 1 + 1) % 1);

      shapes.push(
        { points: [fromX, baseY, fromX, dipY, toX, dipY, toX, baseY + 4], stroke: 1.5, color: OLED.accent, alpha: 0.72 * loopP },
        { points: [toX - 5, baseY + 11, toX, baseY + 3, toX + 5, baseY + 11], stroke: 1.5, color: OLED.accent, alpha: 0.85 * loopP },
        { circle: true, x: px, y: dipY, radius: 3, color: OLED.text, alpha: 0.9 * loopP },
        {
          box: true,
          x: (fromX + toX) / 2 - labelW / 2,
          y: dipY - 11,
          width: labelW,
          height: 22,
          radius: 6,
          color: OLED.bg,
          border: OLED.accent,
          borderWidth: 1,
          alpha: loopP,
        },
        {
          x: (fromX + toX) / 2,
          y: dipY - 7,
          text: scene.loopLabel.toUpperCase(),
          size: "xs",
          color: OLED.accent,
          mono: true,
          bold: true,
          align: "center",
          alpha: loopP,
        },
      );
    }
  }

  scene.steps.forEach((step, i) => {
    const c = cues[i]!;
    const cx = startX + i * (cardW + gap) + cardW / 2;
    drawModuleCard(shapes, cx, cy, cardW, cardH, toneColor(step.tone), {
      enterDt: i === 0 ? Math.max(260, atMs + 260) : atMs - c.enterMs,
      active: i === activeIdx,
      rejectP: c.rejectMs >= 0 ? smooth(atMs - c.rejectMs, 340) : 0,
      indexTag: String(i + 1).padStart(2, "0"),
      metric: step.metric,
      label: step.label,
      sub: step.sub,
    });
  });
}

export function renderContrast(
  shapes: Drawing[],
  scene: ContrastScene,
  width: number,
  height: number,
  words: readonly TimedWord[],
  durationMs: number,
  atMs: number,
): void {
  drawOledChrome(shapes, width, height, scene.kicker || "", "CONTRAST", atMs);

  const gap = 46;
  const panelW = Math.min(340, Math.floor((width - 56 - gap) / 2));
  const leftX = (width - (panelW * 2 + gap)) / 2;
  const rightX = leftX + panelW + gap;
  const panelH = Math.min(250, height - 86);
  const topY = 48 + Math.round((height - 64 - panelH) / 2);

  const rightEnterMs = resolveCueMs(words, scene.right.enterOn, Math.round(durationMs * 0.34));
  const leftRejectMs = scene.left.rejectOn ? resolveCueMs(words, scene.left.rejectOn, -1) : -1;

  const drawSide = (side: ContrastScene["left"], x: number, enterMs: number, rejectMs: number, isRight: boolean) => {
    const enterDt = isRight ? atMs - enterMs : Math.max(260, atMs + 260);
    const sp = cartoonSpring(enterDt, 460);
    const { sx, sy } = squashStretch(enterDt, 420);
    const rejectP = rejectMs >= 0 ? smooth(atMs - rejectMs, 360) : 0;
    const alpha = clamp(sp * 1.25, 0, 1) * lerp(1, 0.32, rejectP);
    if (alpha <= 0.02) return;

    const accent = toneColor(side.tone ?? (isRight ? "accent" : "neutral"));
    const isActive = isRight ? atMs >= rightEnterMs : atMs < rightEnterMs || leftRejectMs < 0;
    const rw = panelW * lerp(0.9, 1, sp) * sx;
    const rh = panelH * lerp(0.9, 1, sp) * sy;
    const rx = x + (panelW - rw) / 2;
    const ry = topY + (panelH - rh) / 2 + lerp(14, 0, sp);

    if (isRight && isActive && sp > 0.4) {
      shapes.push({ box: true, x: rx - 4, y: ry - 4, width: rw + 8, height: rh + 8, radius: 12, color: accent, alpha: 0.13 * alpha });
    }

    shapes.push(
      {
        box: true,
        x: rx,
        y: ry,
        width: rw,
        height: rh,
        radius: 8,
        color: isRight && isActive ? OLED.cardActive : OLED.card,
        border: isRight && isActive ? accent : OLED.borderStrong,
        borderWidth: isRight && isActive ? 1.5 : 1,
        alpha,
      },
      { box: true, x: rx + 14, y: ry + 1, width: rw - 28, height: 2, radius: 1, color: accent, alpha: (isActive ? 0.95 : 0.45) * alpha },
      { x: rx + 16, y: ry + 15, text: side.label.toUpperCase(), size: "xs", color: accent, mono: true, bold: true, alpha },
    );

    let cursorY = ry + 42;
    if (side.metric) {
      shapes.push({ x: rx + 16, y: cursorY, text: side.metric, size: "xl", color: OLED.text, bold: true, mono: true, alpha });
      cursorY += 42;
    }

    const maxChars = Math.max(18, Math.floor((rw - 48) / 7.8));
    side.items.forEach((item, idx) => {
      const itemFallback = enterMs + idx * 900;
      const itemMs = item.enterOn ? resolveCueMs(words, item.enterOn, itemFallback, enterMs) : itemFallback;
      const itemP = isRight || idx > 0 ? smooth(atMs - itemMs, 320) : 1;
      if (itemP <= 0.03) return;
      const slideX = lerp(-10, 0, itemP);
      const lines = wrapLines(item.text, maxChars, 2);
      shapes.push({ circle: true, x: rx + 21 + slideX, y: cursorY + 7, radius: 3, color: accent, alpha: alpha * itemP });
      lines.forEach((line, li) => {
        if (cursorY + li * 18 < ry + rh - 16) {
          shapes.push({ x: rx + 32 + slideX, y: cursorY + li * 18, text: line, size: "sm", color: OLED.text, alpha: alpha * itemP });
        }
      });
      cursorY += lines.length * 18 + 12;
    });

    if (rejectP > 0.05) {
      shapes.push({
        points: [rx + 14, ry + 14, lerp(rx + 14, rx + rw - 14, rejectP), lerp(ry + 14, ry + rh - 14, rejectP)],
        stroke: 2.5,
        color: OLED.danger,
        alpha: 0.9 * rejectP,
      });
    }
  };

  drawSide(scene.left, leftX, 0, leftRejectMs, false);
  drawSide(scene.right, rightX, rightEnterMs, -1, true);

  const midP = smooth(atMs - (rightEnterMs - 140), 300);
  if (midP > 0.05) {
    const midY = topY + panelH / 2;
    shapes.push(
      { circle: true, x: width / 2, y: midY, radius: 17 * midP, color: OLED.bg, border: OLED.accent, borderWidth: 1.5, alpha: midP },
      {
        x: width / 2,
        y: midY - 7,
        text: scene.connector === "arrow" ? "→" : "VS",
        size: "xs",
        color: OLED.accent,
        mono: true,
        bold: true,
        align: "center",
        alpha: midP,
      },
    );
  }
}

export function renderTimeline(
  shapes: Drawing[],
  scene: TimelineScene,
  width: number,
  height: number,
  words: readonly TimedWord[],
  durationMs: number,
  atMs: number,
): void {
  drawOledChrome(shapes, width, height, scene.kicker || "", "TIMELINE", atMs);

  const n = scene.stops.length;
  const cardW = Math.min(200, Math.floor((width - 48) / Math.max(2, Math.ceil(n / 1.4))));
  const cardH = 96;
  const railPad = Math.max(86, Math.round(cardW / 2) + 22);
  const railY = Math.round(height * 0.53);
  const railW = Math.max(200, width - railPad * 2);

  const cues = scene.stops.map((st, idx) =>
    idx === 0 ? 0 : resolveCueMs(words, st.enterOn, Math.round((durationMs * 0.65 * idx) / Math.max(1, n - 1))),
  );

  let activeIdx = 0;
  for (let i = 0; i < n; i++) if (atMs >= cues[i]!) activeIdx = i;
  const segStart = cues[activeIdx]!;
  const segEnd = activeIdx < n - 1 ? cues[activeIdx + 1]! : durationMs;
  const segFrac = segEnd > segStart ? clamp((atMs - segStart) / (segEnd - segStart), 0, 1) : 1;
  const activeRailFrac = clamp((activeIdx + segFrac * (activeIdx < n - 1 ? 0.35 : 0)) / Math.max(1, n - 1), 0, 1);

  shapes.push(
    { box: true, x: railPad, y: railY - 1, width: railW, height: 2, color: OLED.borderStrong, radius: 1 },
    { box: true, x: railPad, y: railY - 1, width: Math.max(2, Math.round(railW * activeRailFrac)), height: 2, color: OLED.accent, radius: 1 },
  );

  scene.stops.forEach((stop, i) => {
    const sx = railPad + (railW * i) / Math.max(1, n - 1);
    const enterDt = i === 0 ? Math.max(240, atMs + 240) : atMs - cues[i]!;
    const alpha = clamp(cartoonSpring(enterDt, 440) * 1.3, 0, 1);
    const isActive = i === activeIdx;
    const accent = toneColor(stop.tone ?? (isActive ? "accent" : "info"));

    shapes.push({
      circle: true,
      x: sx,
      y: railY,
      radius: isActive ? 7 : 5,
      color: isActive ? accent : OLED.card,
      border: alpha > 0.1 ? accent : OLED.borderStrong,
      borderWidth: 2,
    });
    if (alpha <= 0.02) return;

    const above = i % 2 === 0;
    const stemEndY = above ? railY - 22 : railY + 22;
    const cardCy = above ? railY - 22 - cardH / 2 : railY + 22 + cardH / 2;
    shapes.push({ points: [sx, railY + (above ? -7 : 7), sx, stemEndY], stroke: 1.5, color: isActive ? accent : OLED.borderStrong, alpha });

    drawModuleCard(shapes, clamp(sx, cardW / 2 + 16, width - cardW / 2 - 16), cardCy, cardW, cardH, accent, {
      enterDt,
      active: isActive,
      indexTag: stop.marker.toUpperCase(),
      label: stop.label,
      sub: stop.sub,
    });
  });
}
