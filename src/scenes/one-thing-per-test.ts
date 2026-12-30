import { clamp, lerp } from "doomed";
import { INK } from "../exhibit-ink";
import { CARD, EDGE, type Pen } from "./pen";
import { point } from "./pointer";
import { during, type Scene, scene } from "./scene";

/** When it asks again, counted from the first time. It gets faster until there are eight new lines a second. */
const ASKS = ((): number[] => {
  const at = [0];
  let step = 600;
  for (let i = 1; i < 60; i++) {
    if (i > 3) step = Math.max(250, step * 0.87);
    at.push(at[i - 1]! + step);
  }
  return at;
})();

/** `any work?`, and `no`, over and over. `now` is when it halts. */
function asks(pen: Pen, now: number, falls: (fromBottom: number) => number): void {
  const line = pen.lineOf(15) * 1.05;
  const last = ASKS.findLastIndex((at) => at <= now);
  if (last < 0) return;
  const step = (ASKS[last + 1] ?? Infinity) - ASKS[last]!;
  const since = now - ASKS[last]!;
  // The stack moves up while a new pair comes in at the bottom.
  const pushed = clamp(since / Math.min(260, step * 0.8), 0, 1);
  const lowest = Math.min(150, -150 + (last + pushed) * line * 2);
  for (let i = last; i >= 0; i--) {
    const y = lowest - (last - i) * line * 2 + (lowest < 150 ? (1 - pushed) * line * 2 : 0);
    if (y < -215) break;
    const drop = falls((last - i) * 2);
    const seen = clamp((y + 205) / 50, 0, 1);
    const question = "any work?".slice(0, i === last ? Math.ceil((since / (step * 0.45)) * 9) : 9);
    pen.text(question, -90, y + 520 * drop, { size: 15, alpha: seen });
    if (i < last || since > step * 0.5) pen.text("no", 60, y + 520 * falls((last - i) * 2 + 1), { size: 15, color: INK.comment, alpha: seen });
  }
}

const doingNothing = scene(
  { doomed: "Doomed", much: "how much", nothing: "nothing", checking: "checking", zack: "Zack", changed: "changed", sleeps: "sleeps", like: "this", there: "There", last: "nothing" },
  {
    pictures: ["doomed-logo"],
    draw: (s) => {
      const { pen, t, atMs, p, move, controls, room } = s;
      const logo = during(s, t.doomed, t.much - 300, 500);
      if (logo > 0) pen.picture(s.media("doomed-logo"), { x: -120, y: -75, width: 240, height: 150 }, { alpha: logo });

      const used = pen.part(0, -12 * move(t.checking - 420, 420, "in"), { alpha: 1 - p(t.checking - 420, 400) });
      used.text("processor while idle", -150, 0, { size: 16, color: INK.comment, alpha: p(t.much, 340) });
      used.text("0.55%", -150 + pen.widthOf(22, 16), 0, { size: 16, alpha: p(t.nothing, 340) });

      if (atMs >= t.checking && atMs < t.changed + 1500) {
        const halted = Math.min(atMs, t.changed) - t.checking;
        asks(pen, halted, (row) => move(t.changed + 500 + Math.min(row, 16) * 22, 380, "in"));
      }

      const word = pen.part(0, 0, { alpha: p(t.sleeps - 200, 340) });
      const width = pen.widthOf(6, 20);
      const mark = p(t.last, 340);
      if (mark > 0) {
        word.box({ x: -width / 2 - 6, y: -15, width: (width + 12) * mark, height: 30 }, { color: INK.good, alpha: 0.24, radius: 2 });
        word.box({ x: -width / 2 - 6, y: 15, width: (width + 12) * mark, height: 1.6 }, { color: INK.good });
      }
      word.text("asleep", 0, 0, { size: 20, align: "center" });

      point(s, [{ at: t.like, x: controls.play.x, y: controls.play.y, press: true }], { x: room.width * 0.22, y: room.height + 30 }, 350);
    },
    // A picture of a paused player over a silence in the recording, so the lesson can never get stuck.
    controls: ({ t, p, atMs, durationMs }) => {
      const isHeld = atMs >= t.like && atMs < t.there;
      const real = atMs / durationMs;
      const stood = t.like / durationMs;
      return {
        alpha: p(t.like - 700, 400) * (1 - p(t.there + 1300, 400)),
        ratio: isHeld ? stood : atMs < t.like ? real : lerp(stood, real, p(t.there, 300)),
        isPlaying: !isHeld,
        ...(isHeld && { lit: "play" as const }),
      };
    },
    hold: ({ t, end }) => ({ from: end.like, to: t.there - 60 }),
  },
);

const WORDS = ["measure", "change", "measure"] as const;

/** A number that runs down, with a bar that gets shorter and leaves its outline behind. */
function measured(pen: Pen, { y, label, from, to, unit, run }: { y: number; label: string; from: number; to: number; unit: string; run: number }): void {
  const value = lerp(from, to, run);
  const digits = from < 1 ? 2 : 1;
  pen.text(label, -180, y, { size: 14, color: INK.comment });
  pen.text(`${value.toFixed(digits)}${unit}`, 180, y, { size: 20, align: "end", color: run >= 1 ? INK.good : INK.text });
  const at = y + 24;
  pen.box({ x: -180, y: at, width: (360 * value) / from, height: 14 }, { color: run >= 1 ? INK.good : INK.text, radius: 1 });
  pen.line([-180, at, 180, at, 180, at + 14, -180, at + 14, -180, at], { color: INK.comment, width: 1.2, alpha: 0.7 });
}

const measureItAgain = scene(
  { again: "again", click: "click", measure: "Measure", change: "Change", measure2: "Measure", three: "three", things: "things", announce: "announce", explain: "explain", specific: "This is for", bug: "bug", whole: "whole", carefully: "carefully" },
  {
    draw: (s) => {
      const { pen, t, atMs, durationMs, p, move } = s;
      const numbers = 1 - p(t.measure - 420, 340);
      if (numbers > 0) {
        measured(pen.part(0, 0, { alpha: numbers * p(0, 340) }), { y: -84, label: "processor while idle", from: 0.55, to: 0.04, unit: "%", run: p(t.again, 1200, "out") });
        measured(pen.part(0, 0, { alpha: numbers * p(t.click - 1300, 340) }), { y: 30, label: "answer to a click", from: 12.1, to: 3.7, unit: " ms", run: p(t.click, 1200, "out") });
      }

      // Three words, and a small light that goes from one to the next.
      const comes = [t.measure, t.change, t.measure2];
     
      const zoom = clamp((atMs - t.whole) / 2500, 0, 1);
      const words = during(s, t.measure - 200, t.three - 300, 300) + p(t.specific, 340);
      if (words > 0 && zoom <= 0) {
        const row = pen.part(0, 0, { alpha: words });
        const isBack = atMs >= t.specific;
        for (const [i, word] of WORDS.entries()) {
          const on = isBack ? 1 : p(comes[i]!, 200) * (1 - (i < 2 ? p(comes[i + 1]!, 200) : 0));
          row.text(word, (i - 1) * 140, 0, { size: 20, align: "center", alpha: lerp(0.3, 1, on) });
        }
        if (!isBack) {
          const x = -140 + 140 * move(comes[1]! - 260, 300) + 140 * move(comes[2]! - 260, 300);
          row.circle(x, 28, 3.4, { color: INK.good });
        }
        const one = p(t.bug, 340);
        const text = "0.55% → 0.04%";
        row.text(text.slice(0, 8), -pen.widthOf(text.length, 16) / 2, 48, { size: 16, color: INK.comment, alpha: one });
        row.text(text.slice(8), pen.widthOf(8 - text.length / 2, 16), 48, { size: 16, color: INK.good, alpha: one });
      }

      const test = during(s, t.three - 400, t.specific - 300, 300);
      if (test > 0) {
        const all = pen.part(0, 20, { alpha: test });
        const on = move(t.things, 180);
        for (let i = 0; i < 3; i++) {
          const x = (i - 1) * 96;
          const asked = p(t.explain + i * 260, 240);
          const knob = all.part(x, 0, { alpha: 1 - asked });
          knob.box({ x: -26, y: -14, width: 52, height: 28 }, { color: on > 0.5 ? INK.good : CARD, border: on > 0.5 ? INK.good : EDGE, radius: 14 });
          knob.circle(lerp(-12, 12, on), 0, 10, { color: 0xffffff });
          all.text("?", x, 0, { size: 28, align: "center", color: INK.note, alpha: asked });
        }
        const faster = p(t.things + 180, 700, "out");
        all.box({ x: -122, y: 52, width: lerp(244, 96, faster), height: 14 }, { color: faster >= 1 ? INK.good : INK.text, radius: 1 });
        all.line([-122, 52, 122, 52, 122, 66, -122, 66, -122, 52], { color: INK.comment, width: 1.2, alpha: 0.7 });
        const unrolled = move(t.announce, 420, "out");
        if (unrolled > 0) {
          all.box({ x: -150, y: -104, width: 300, height: 48 * unrolled }, { color: INK.note, radius: 2 });
          all.text("IT IS FASTER", 0, -80, { size: 20, bold: true, align: "center", color: 0x000000, alpha: clamp(unrolled * 4 - 3, 0, 1) });
        }
      }

      if (zoom > 0) everything(pen.part(0, 0, { alpha: 1 - p(Math.min(t.carefully + 700, durationMs - 1300), 1100) }), zoom);
    },
  },
);

/** The three words again and again, until they are only a texture. It moves away at one speed. */
function everything(pen: Pen, zoom: number): void {
  const scale = 0.085 ** zoom;
  const far = pen.part(0, 0, { scale });
  const [stepX, stepY] = [460, 58];
  /** How much of something shows, near the edge of the stage. */
  const shows = (x: number, y: number, half: number): number => clamp(Math.min((222 - (Math.abs(x) + half) * scale) / 24, (182 - Math.abs(y) * scale) / 20), 0, 1);
  const columns = Math.ceil(240 / (stepX * scale));
  const rows = Math.ceil(200 / (stepY * scale));
  const isText = scale > 0.8;
  const isWhole = scale < 0.24;
  for (let row = -rows; row <= rows; row++) {
    for (let column = -columns; column <= columns; column++) {
      const [x, y] = [column * stepX, row * stepY];
      const isFirst = row === 0 && column === 0;
      const alpha = (isFirst ? 1 : Math.min(1, zoom * 5)) * lerp(0.9, 0.5, zoom);
      if (isWhole) far.box({ x: x - 185, y: y - 7, width: 370, height: 14 }, { color: INK.comment, alpha: alpha * shows(x, y, 185) });
      else for (let i = 0; i < 3; i++) {
        const at = x + (i - 1) * 140;
        const seen = alpha * shows(at, y, 42);
        if (isText) far.text(WORDS[i]!, at, y, { size: 20, align: "center", alpha: seen });
        else far.box({ x: at - 42, y: y - 6, width: 84, height: 12 }, { color: INK.text, alpha: seen * 0.8, radius: 3 });
      }
    }
  }
}

export const oneThingPerTest: Record<string, Scene> = {
  "one-thing-per-test/1": doingNothing,
  "one-thing-per-test/2": measureItAgain,
};
