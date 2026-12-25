import { clamp, type Drawing, lerp } from "doomed";
import type { TimedWord } from "../subtitles";
import type { BarsScene, MatrixScene, Quadrant, StackScene } from "./grammar";
import { cartoonSpring, drawModuleCard, drawOledChrome, OLED, resolveCueMs, smooth, toneColor, wrapLines } from "./primitives";

export function renderBars(
  shapes: Drawing[],
  scene: BarsScene,
  width: number,
  height: number,
  words: readonly TimedWord[],
  durationMs: number,
  atMs: number,
): void {
  drawOledChrome(shapes, width, height, scene.kicker || "", "METRICS", atMs);

  const n = scene.bars.length;
  const padX = 34;
  const labelW = Math.min(200, Math.round(width * 0.28));
  const valueW = 74;
  const trackX = padX + labelW + 14;
  const trackW = Math.max(140, width - trackX - padX - valueW);

  const availH = height - 86;
  const rowH = Math.min(54, Math.floor(availH / Math.max(1, n)));
  const totalH = rowH * n;
  const startY = 52 + Math.round((availH - totalH) / 2);

  for (const frac of [0.25, 0.5, 0.75, 1]) {
    shapes.push({ box: true, x: trackX + Math.round(trackW * frac), y: startY - 6, width: 1, height: totalH + 10, color: OLED.border, alpha: 0.4 });
  }

  const cues = scene.bars.map((b, idx) => {
    const enterMs = idx === 0 ? 0 : resolveCueMs(words, b.enterOn, Math.round((durationMs * 0.58 * idx) / Math.max(1, n - 1)));
    return { enterMs, focusMs: b.focusOn ? resolveCueMs(words, b.focusOn, enterMs, enterMs) : enterMs };
  });

  let activeIdx = 0;
  cues.forEach((c, i) => {
    if (atMs >= c.focusMs) activeIdx = i;
  });

  scene.bars.forEach((bar, i) => {
    const enterDt = i === 0 ? Math.max(220, atMs + 220) : atMs - cues[i]!.enterMs;
    const fillP = cartoonSpring(enterDt, 560);
    const alpha = clamp(fillP * 1.4, 0, 1);
    if (alpha <= 0.02) return;

    const barY = startY + i * rowH + Math.round(rowH / 2) - 8;
    const isActive = i === activeIdx;
    const accent = toneColor(bar.tone ?? (isActive ? "accent" : "info"));
    const fillW = Math.max(4, Math.round(trackW * (clamp(bar.value, 2, 100) / 100) * clamp(fillP, 0, 1.04)));

    shapes.push({
      x: padX,
      y: barY - (bar.sub ? 5 : 1),
      text: wrapLines(bar.label, Math.floor(labelW / 8), 1)[0] ?? bar.label,
      size: "sm",
      color: isActive ? OLED.text : OLED.muted,
      bold: isActive,
      alpha,
    });
    if (bar.sub) {
      shapes.push({
        x: padX,
        y: barY + 13,
        text: wrapLines(bar.sub, Math.floor(labelW / 7), 1)[0] ?? bar.sub,
        size: "xs",
        color: OLED.dim,
        mono: true,
        alpha,
      });
    }

    shapes.push(
      { box: true, x: trackX, y: barY, width: trackW, height: 16, radius: 4, color: OLED.card, border: OLED.border, borderWidth: 1, alpha },
      { box: true, x: trackX + 1, y: barY + 1, width: Math.min(trackW - 2, fillW), height: 14, radius: 3, color: accent, alpha: (isActive ? 0.95 : 0.65) * alpha },
    );

    if (isActive && fillW > 8) {
      shapes.push({
        box: true,
        x: trackX + Math.min(trackW - 5, fillW - 3),
        y: barY + 2,
        width: 3,
        height: 12,
        radius: 1.5,
        color: OLED.text,
        alpha: 0.9 * alpha,
      });
    }

    const baseDisplay = bar.displayValue || `${Math.round(bar.value * clamp(fillP, 0, 1))}${scene.unit ?? "%"}`;
    const animatedReadout =
      fillP < 0.95 && /^\d+/.test(baseDisplay)
        ? baseDisplay.replace(/^\d+/, (m) => String(Math.round(Number(m) * clamp(fillP, 0, 1))))
        : baseDisplay;

    shapes.push({
      x: width - padX,
      y: barY,
      text: animatedReadout,
      size: "sm",
      color: isActive ? OLED.text : OLED.muted,
      mono: true,
      bold: isActive,
      align: "end",
      alpha,
    });
  });
}

export function renderMatrix(
  shapes: Drawing[],
  scene: MatrixScene,
  width: number,
  height: number,
  words: readonly TimedWord[],
  durationMs: number,
  atMs: number,
): void {
  drawOledChrome(shapes, width, height, scene.kicker || "", "MATRIX", atMs);

  const areaX = 48;
  const areaY = 56;
  const areaW = width - 96;
  const areaH = height - 92;
  const midX = areaX + areaW / 2;
  const midY = areaY + areaH / 2;

  shapes.push(
    { box: true, x: areaX, y: midY, width: areaW, height: 1, color: OLED.borderStrong, alpha: 0.7 },
    { box: true, x: midX, y: areaY, width: 1, height: areaH, color: OLED.borderStrong, alpha: 0.7 },
    { x: midX, y: areaY - 14, text: `↑ ${scene.yHigh.toUpperCase()}`, size: "xs", color: OLED.muted, mono: true, align: "center" },
    { x: midX, y: areaY + areaH + 6, text: `↓ ${scene.yLow.toUpperCase()}`, size: "xs", color: OLED.dim, mono: true, align: "center" },
    { x: areaX, y: midY - 16, text: scene.xLow.toUpperCase(), size: "xs", color: OLED.dim, mono: true },
    { x: areaX + areaW, y: midY - 16, text: scene.xHigh.toUpperCase(), size: "xs", color: OLED.muted, mono: true, align: "end" },
  );

  const qCenter = (q: Quadrant) => ({
    cx: q === "tl" || q === "bl" ? areaX + areaW * 0.25 : areaX + areaW * 0.75,
    cy: q === "tl" || q === "tr" ? areaY + areaH * 0.25 : areaY + areaH * 0.75,
  });

  const cues = scene.points.map((pt, idx) => {
    const enterMs = idx === 0 ? 0 : resolveCueMs(words, pt.enterOn, Math.round((durationMs * 0.56 * idx) / Math.max(1, scene.points.length)));
    return { enterMs, focusMs: pt.focusOn ? resolveCueMs(words, pt.focusOn, enterMs, enterMs) : enterMs };
  });

  let activeIdx = 0;
  cues.forEach((c, i) => {
    if (atMs >= c.focusMs) activeIdx = i;
  });

  if (scene.shiftFrom && scene.shiftTo && scene.shiftFrom !== scene.shiftTo) {
    const sp = smooth(atMs - resolveCueMs(words, scene.shiftOn, Math.round(durationMs * 0.55)), 520);
    if (sp > 0.04) {
      const a = qCenter(scene.shiftFrom);
      const b = qCenter(scene.shiftTo);
      const ex = lerp(a.cx, b.cx, sp);
      const ey = lerp(a.cy, b.cy, sp);
      shapes.push(
        { points: [a.cx, a.cy, ex, ey], stroke: 2, color: OLED.accent, alpha: 0.85 * sp },
        { circle: true, x: ex, y: ey, radius: 5, color: OLED.accent, alpha: sp },
      );
    }
  }

  const cardW = Math.min(240, Math.floor(areaW * 0.42));
  const cardH = Math.min(96, Math.floor(areaH * 0.38));

  scene.points.forEach((pt, i) => {
    const pos = qCenter(pt.quadrant);
    drawModuleCard(shapes, pos.cx, pos.cy, cardW, cardH, toneColor(pt.tone), {
      enterDt: i === 0 ? Math.max(240, atMs + 240) : atMs - cues[i]!.enterMs,
      active: i === activeIdx,
      metric: pt.metric,
      label: pt.label,
      sub: pt.sub,
    });
  });
}

export function renderStack(
  shapes: Drawing[],
  scene: StackScene,
  width: number,
  height: number,
  words: readonly TimedWord[],
  durationMs: number,
  atMs: number,
): void {
  drawOledChrome(shapes, width, height, scene.kicker || "", "STACK", atMs);

  const n = scene.layers.length;
  const gap = 10;
  const availH = height - 76;
  const layerH = Math.min(62, Math.floor((availH - gap * (n - 1)) / n));
  const topY = 48 + Math.round((availH - (layerH * n + gap * (n - 1))) / 2);
  const maxW = Math.min(560, width - 96);

  const cues = scene.layers.map((layer, idx) => {
    const enterMs = idx === 0 ? 0 : resolveCueMs(words, layer.enterOn, Math.round((durationMs * 0.6 * idx) / Math.max(1, n - 1)));
    return { enterMs, focusMs: layer.focusOn ? resolveCueMs(words, layer.focusOn, enterMs, enterMs) : enterMs };
  });

  let activeIdx = 0;
  cues.forEach((c, i) => {
    if (atMs >= c.focusMs) activeIdx = i;
  });

  scene.layers.forEach((layer, idx) => {
    const slot = scene.direction === "top-down" ? idx : n - 1 - idx;
    const cy = topY + slot * (layerH + gap) + layerH / 2;
    const w = Math.round(maxW * (scene.direction === "top-down" ? 1 : lerp(1, 0.78, idx / Math.max(1, n - 1))));
    const enterDt = idx === 0 ? Math.max(240, atMs + 240) : atMs - cues[idx]!.enterMs;
    const sp = cartoonSpring(enterDt, 460);
    const alpha = clamp(sp * 1.25, 0, 1);
    if (alpha <= 0.02) return;

    const isActive = idx === activeIdx;
    const accent = toneColor(layer.tone ?? (isActive ? "accent" : "neutral"));
    const x = (width - w) / 2;
    const y = cy - layerH / 2 + lerp(16, 0, sp);

    if (isActive) {
      shapes.push({ box: true, x: x - 4, y: y - 4, width: w + 8, height: layerH + 8, radius: 12, color: accent, alpha: 0.14 * alpha });
    }

    shapes.push(
      {
        box: true,
        x,
        y,
        width: w,
        height: layerH,
        radius: 8,
        color: isActive ? OLED.cardActive : OLED.card,
        border: isActive ? accent : OLED.borderStrong,
        borderWidth: isActive ? 1.5 : 1,
        alpha,
      },
      { box: true, x: x + 2, y: y + 10, width: 3, height: layerH - 20, radius: 1.5, color: accent, alpha: (isActive ? 0.95 : 0.5) * alpha },
      { x: x + 16, y: y + Math.round(layerH / 2) - 7, text: String(idx + 1).padStart(2, "0"), size: "xs", color: accent, mono: true, bold: true, alpha },
      {
        x: x + 44,
        y: y + (layer.sub ? 12 : Math.round(layerH / 2) - 9),
        text: wrapLines(layer.label, Math.floor((w - 130) / 8.5), 1)[0] ?? layer.label,
        size: "md",
        color: OLED.text,
        bold: true,
        alpha,
      },
    );

    if (layer.sub) {
      shapes.push({ x: x + 44, y: y + 33, text: wrapLines(layer.sub, Math.floor((w - 120) / 7.2), 1)[0] ?? layer.sub, size: "xs", color: OLED.muted, alpha });
    }
    if (layer.metric) {
      shapes.push({
        x: x + w - 16,
        y: y + Math.round(layerH / 2) - 7,
        text: layer.metric.toUpperCase(),
        size: "xs",
        color: isActive ? OLED.text : OLED.muted,
        mono: true,
        bold: true,
        align: "end",
        alpha,
      });
    }
  });
}
