import { clamp, lerp } from "doomed";
import { INK } from "../exhibit-ink";
import { zack } from "./passage";
import { CARD, EDGE, PAGE, Pen } from "./pen";
import { drawHand, handAt, point } from "./pointer";
import { chance, dashes } from "./props";
import { during, type Scene, scene, type Shot } from "./scene";

const HATES = "I kinda hate this UI.";
const NOTES = ["Make the timeline go all the way up and down the page", "The legend looks kinda crappy.", "Remove the shapes, space out the events a bit more"] as const;
const PUSH = "Ok push it and also run the skill to fill out more data";

/** The sketch lies exactly on a picture of the real page, which is 1280 by 800. */
const REAL = { x: -220, y: -197, width: 440, height: 275 };
const U = REAL.width / 1280;
const rx = (x: number) => REAL.x + x * U;
const ry = (y: number) => REAL.y + y * U;
const SHEET = 0x111214;
const LINE_X = 325;
const EVENTS = [316, 369, 421, 474, 717, 770];
const LEGEND = [[458, 547], [566, 716], [736, 797], [817, 883], [903, 997], [1017, 1107]] as const;
/** The part of the page that holds its legend. */
const LEGEND_BOX = { x: rx(446), y: ry(190), width: 673 * U, height: 38 * U };

/** On a phone the sketch is smaller, so that all notes fit under it. */
const small = ({ isNarrow }: { isNarrow: boolean }) => (isNarrow ? 0.8 : 1);
const sheetOf = (shot: Pick<Shot, "pen" | "isNarrow">): Pen => shot.pen.part(0, REAL.y * (1 - small(shot)), { scale: small(shot) });
/** How long the text of an event is on the page. */
const eventWidth = (i: number) => 300 + 240 * chance(i, 5);

interface Sketch {
  /** How much of it is drawn. */
  drawn: number;
  /** Where the timeline starts and ends on the page. */
  line: readonly [number, number] | null;
  neat: (index: number) => number;
  shape: (index: number) => number;
  spaced: number;
  /** Small parts that move a bit because someone can't leave them alone. */
  fidget?: (index: number) => number;
  /** What is above this isn't a sketch anymore. */
  reached?: number;
}

function drawSketch(pen: Pen, { drawn, line, neat, shape, spaced, fidget = () => 0, reached = REAL.y - 40 }: Sketch): void {
  const left = (at: number) => clamp((at - reached) / 14, 0, 1);
  const step = (from: number, length = 0.45) => clamp((drawn - from) / length, 0, 1);
  const { x, y, width, height } = REAL;
  const ink = { color: INK.text, alpha: 0.85, width: 1.3 };
  const tick = { color: INK.text, alpha: 0.5, width: 1.3 };
  const outline = { color: INK.text, width: 1.3, fill: SHEET };
  const isWhole = reached < y;
  if (isWhole) pen.box(REAL, { color: SHEET, alpha: step(0, 0.2) });
  if (!isWhole) pen.line([x + 0.8, Math.min(reached, y + height), x, y + height - 0.5, x + width * 0.55, y + height + 0.9, x + width + 0.6, y + height, x + width, Math.min(reached, y + height)], { ...ink, alpha: 0.85 * left(y + height) });
  else pen.trace([x, y + 1, x + width * 0.4, y - 0.6, x + width, y + 0.8, x + width - 0.8, y + height * 0.5, x + width + 0.6, y + height, x + width * 0.55, y + height + 0.9, x, y + height - 0.5, x + 0.8, y + height * 0.4, x, y + 1], step(0, 0.6), ink);
  const from = Math.max(ry(line?.[0] ?? 0), reached);
  const to = ry(line?.[1] ?? 0);
  if (line && from < to) pen.trace([rx(LINE_X), from, rx(LINE_X) + 0.7, (from + to) / 2, rx(LINE_X), to], step(0.15), { ...ink, width: 2 });
  if (step(0.35) >= 1) pen.circle(rx(156), ry(105), 41 * U, { color: SHEET, border: INK.text, borderWidth: 1.3, alpha: 0.85 * left(ry(105)) });
  dashes(pen, rx(458) + fidget(1), ry(91), 182 * U, 3, step(0.35), { color: INK.text, height: 6, alpha: 0.8 * left(ry(91)) });
  dashes(pen, rx(458), ry(125) + fidget(2), 480 * U, 8, step(0.45), { height: 3.4, alpha: 0.8 * left(ry(125)) });
  dashes(pen, rx(458) + fidget(3), ry(267), 604 * U, 12, step(0.5), { height: 3, alpha: 0.8 * left(ry(267)) });
  for (const [i, [from, to]] of LEGEND.entries()) {
    const tidy = neat(i);
    const crowded = 470 + i * 62;
    const label = pen.part(rx(lerp(crowded, from, tidy)), ry(209 + (1 - tidy) * (chance(i, 4) - 0.5) * 44), { turn: (1 - tidy) * (chance(i, 7) - 0.5) * 0.62, alpha: step(0.5 + i * 0.03, 0.3) * left(ry(209)) });
    label.line([0, 0, 16 * U, 0], ink);
    label.circle(16 * U, 0, 5 * U, { color: INK.text, alpha: 0.85 });
    label.box({ x: 29 * U, y: -1.7, width: (to - from - 29) * U, height: 3.4 }, { color: INK.comment, radius: 1.7 });
  }
  for (const [i, final] of EVENTS.entries()) {
    const at = ry(lerp(312 + i * 27, final, spaced)) + fidget(i + 5);
    const row = pen.part(0, at, { alpha: step(0.5 + i * 0.05, 0.25) * left(at) });
    row.line([rx(LINE_X), 0, rx(435), 0], tick);
    dashes(row, rx(234), 0, 68 * U, i + 30, 1, { height: 2.6, alpha: 0.6 });
    dashes(row, rx(458), 0, eventWidth(i) * U, i + 20, 1, { height: 3, color: INK.text, alpha: 0.7 });
    const size = 6 * shape(i);
    if (size > 0.1) {
      const at = row.part(rx(435), 0, { scale: size / 6 });
      if (i % 3 === 0) at.circle(0, 0, 4.6, { color: SHEET, border: INK.text, borderWidth: 1.3 });
      else if (i % 3 === 1) at.line([-4.4, -4.4, 4.4, -4.4, 4.4, 4.4, -4.4, 4.4, -4.4, -4.4], outline);
      else at.line(Array.from({ length: 11 }, (_, n) => [Math.sin((n * Math.PI) / 5) * (n % 2 ? 2.4 : 6), -Math.cos((n * Math.PI) / 5) * (n % 2 ? 2.4 : 6)]).flat(), outline);
    }
  }
}

const PULL = { rise: 420, wait: 200, through: 480, turn: 380, fall: 600, lean: 500 } as const;

/** Where the line is while she pulls it out of the sketch. Everything is in pixels. */
function pulled(shot: Shot<"fine" | "part">) {
  const { t, move, room, stage, isNarrow } = shot;
  const pen = sheetOf(shot);
  const [x, top] = pen.point(rx(LINE_X), ry(300));
  const [, bottom] = pen.point(0, ry(560));
  const [, edge] = pen.point(0, REAL.y);
  const [, floor] = pen.point(0, REAL.y + REAL.height);
  const through = t.fine + PULL.rise + PULL.wait;
  const grabs = through + PULL.through + PULL.turn;
  const lean = grabs + PULL.fall + 60;
  const back = move(t.part, 600);
  const up = lerp(top, edge, move(t.fine, PULL.rise, "in")) + (-10 - edge) * move(through, PULL.through, "in");
  const down = lerp(bottom, room.height + 24, move(grabs, PULL.fall));
  const tilt = move(lean, PULL.lean, "inOut") * (1 - back);
  return {
    x, top, bottom, edge, through, grabs, lean, back,
    from: lerp(up, edge, back),
    to: lerp(down, floor, back),
    // It ends up against her words.
    head: x + ((isNarrow ? 60 : stage.x + 100) - x) * tilt,
    foot: x + ((isNarrow ? 22 : stage.x - 92) - x) * tilt,
  };
}

const reactToAPicture = scene(
  { site: "zack.md", feedback: "feedback", mockup: "a mockup", notes: "notes", fine: "Fine", excuse: "Excuse me", next: "Next", then: "next", see: "see", part: "That part" },
  {
    pictures: ["zack-md-old-top", "zack-md-old-bottom"],
    draw: (s) => {
      const { pen, t, atMs, p, move, room, isNarrow } = s;
      const lands = t.feedback;
      const folds = t.mockup - 760;
      const width = 440;
      const half = (width * 533) / 1280;
      if (atMs < folds + 700) {
        // The lower half folds up over the upper one, and the whole letter leaves.
        const fold = move(folds, 360);
        const gone = move(folds + 330, 360, "in");
        const page = pen.part(0, 460 * gone, { alpha: p(0, 420) * (s.isStill ? 1 - gone : 1) });
        const dim = lerp(1, 0.3, p(lands, 340));
        page.picture(s.media("zack-md-old-top"), { x: -width / 2, y: -half, width, height: half }, { alpha: dim });
        const flap = Math.cos(fold * Math.PI);
        if (flap > 0) page.picture(s.media("zack-md-old-bottom"), { x: -width / 2, y: 0, width, height: half * flap }, { alpha: dim });
        else page.box({ x: -width / 2, y: half * flap, width, height: -half * flap }, { color: 0x17181b, border: INK.idle });
        const drop = move(lands - 220, 220, "out");
        zack(page.part(0, -30 * (1 - drop), { alpha: p(lands - 220, 160) * (1 - p(folds, 200)) }), HATES, { x: -220, y: -18, width: 440, size: 20, align: "center" });
      }

      const line = pulled(s);
      const isOut = atMs >= t.fine;
      const legendAt = t.next;
      const shapesAt = t.then;
      const sheet = sheetOf(s);
      const scale = small(s);
      const down = REAL.y + REAL.height * scale;
      drawSketch(sheet, {
        drawn: move(t.mockup, 1400),
        line: isOut ? null : [300, 560],
        neat: (i) => move(legendAt + (5 - i) * 45, 280, "out"),
        shape: (i) => 1 - move(shapesAt + i * 120, 200, "in"),
        spaced: move(shapesAt + 950, 800),
      });
      const thingX = (y: number) => lerp(line.head, line.foot, clamp(y / room.height, 0, 1));
      if (isOut) s.pen.shapes.push({ points: [thingX(line.from), line.from, thingX(line.to), line.to], stroke: 2.6, color: INK.text, alpha: 0.92 });
      pen.text("drawn for this lesson", (REAL.x + REAL.width) * scale, REAL.y - 11, { size: 10, color: INK.comment, align: "end", alpha: p(t.mockup + 1100, 340) });

      // The notes, one under the other.
      const fade = 1 - p(t.part - 420, 400);
      let y = down + 10;
      const starts = [t.notes, legendAt - 900, shapesAt - 900];
      const place = (x: number, at: number) => [rx(x) * scale, REAL.y + (ry(at) - REAL.y) * scale] as const;
      const things = [null, place(1112, 209), place(470 + eventWidth(2), EVENTS[2]!)] as const;
      for (const [i, note] of NOTES.entries()) {
        const at = starts[i]!;
        const seen = p(at, 340) * fade;
        const now = i === 2 || atMs < starts[i + 1]! ? 1 : lerp(1, 0.45, p(starts[i + 1]!, 340) * (1 - p(t.see - 300, 300)));
        const quote = zack(pen.part(0, 10 * (1 - move(at, 400, "out"))), note, { x: REAL.x, y, width: REAL.width + 10, size: 10.5, alpha: seen * now });
        const row = y + quote.height / 2;
        const joined = p(t.see, 420) * fade;
        const look = { color: INK.string, alpha: 0.75, width: 1.2 };
        const thing = things[i];
        if (thing) {
          const side = REAL.x + REAL.width + (i === 1 ? 7 : 13);
          pen.trace([Math.min(REAL.x + quote.width + 7, side - 4), row, side, row, side, thing[1], thing[0], thing[1]], joined, look);
        } else {
          const [, ly] = pen.point(0, down - 10);
          const lx = (thingX(ly) - pen.cx) / pen.k;
          pen.trace([REAL.x - 5, row, REAL.x - 11, row, REAL.x - 11, down - 10, lx, down - 10], joined, look);
        }
        y += quote.height + (isNarrow ? 4 : 9);
      }

      const pull = (at: number, ms: number, to: number, curve: "in" | "inOut") => ({ at, ms, x: line.x, y: to, drag: true, curve });
      point(s, [
        { at: t.fine, x: line.x, y: line.top, press: true },
        pull(t.fine + PULL.rise, PULL.rise, line.edge, "in"),
        pull(line.through, PULL.wait, line.edge, "in"),
        pull(line.through + PULL.through, PULL.through, 4, "in"),
        { at: line.grabs, ms: PULL.turn - 150, x: line.x, y: line.bottom },
        pull(line.grabs + PULL.fall, PULL.fall, room.height + 24, "inOut"),
      ]);
      const [tapX, tapY] = sheet.point(rx(470 + 6 * 62), ry(209));
      if (atMs > t.next - 900) drawHand(s, handAt(s, [{ at: t.next, x: tapX, y: tapY, press: true }]));
    },
    controls: ({ t, p, atMs, durationMs }) => ({ alpha: p(t.fine + 300, 400) * (1 - p(t.excuse + 1500, 400)), ratio: atMs / durationMs, isPlaying: true }),
    words: (s) => {
      const { lean, back } = pulled(s);
      const far = s.isNarrow ? 16 : -32;
      return { shift: (paragraph) => far * s.move(lean + PULL.lean * 0.55 + paragraph * 50, 420, "out") * (1 - back) };
    },
  },
);

/** The time on a clock, from minutes after noon. */
function clockAt(minutes: number): string {
  const hour = Math.floor(minutes / 60) % 24;
  return `${hour % 12 || 12}:${String(Math.floor(minutes % 60)).padStart(2, "0")} ${hour < 12 ? "PM" : "AM"}`;
}

const DONE_AT = 13 * 60 + 28;

const reachOf = (p: number) => REAL.y - 36 + (REAL.height + 72) * p;

/** Color goes down over the sketch like ink in water. What isn't reached yet is still a sketch. */
function ink(pen: Pen, p: number, isStill: boolean): void {
  if (isStill) return pen.box(REAL, { color: SHEET, alpha: 1 - p });
  const columns = 44;
  const width = REAL.width / columns;
  for (let i = 0; i < columns; i++) {
    const wave = Math.sin(i * 0.42 + p * 5) * 9 + Math.sin(i * 0.17 - p * 3) * 13;
    for (const [n, alpha] of [0.35, 0.5, 0.65, 1].entries()) {
      const top = clamp(reachOf(p) + wave + n * 9, REAL.y, REAL.y + REAL.height);
      const height = n < 3 ? Math.min(9, REAL.y + REAL.height - top) : REAL.y + REAL.height - top;
      pen.box({ x: REAL.x + i * width, y: top, width: width + 0.3, height }, { color: SHEET, alpha });
    }
  }
}

const okPushIt = scene(
  { rest: "rest of the", right: "right", skill: "skill", saved: "saved", needs: "needs it", fifteen: "Fifteen", live: "live", first: "first message", almost: "almost", legend: "legend" },
  {
    pictures: ["zack-md-new"],
    draw: (s) => {
      const { pen, t, end, atMs, p, move, isStill } = s;
      const sheet = sheetOf(s);
      const stops = t.rest + 2400;
      const turned = move(t.live, 1600);
      const busy = p(t.rest, 300) * (1 - p(stops - 300, 300));
      const fidget = (i: number) => (isStill ? 0 : busy * 3.4 * Math.sin(atMs / (260 + 70 * (i % 4)) + i * 2));
      const sketch = { drawn: 1, line: [0, 800] as const, neat: () => 1, shape: () => 0, spaced: 1, fidget };
      if (turned > 0) sheet.picture(s.media("zack-md-new"), REAL);
      if (turned < 1 && turned > 0) ink(sheet, turned, isStill);
      if (turned < 1) drawSketch(sheet, isStill || turned === 0 ? sketch : { ...sketch, reached: reachOf(turned) });

      // Everything but the legend goes down.
      const dim = p(t.legend, 340) * 0.7;
      const box = LEGEND_BOX;
      const right = REAL.x + REAL.width;
      const bottom = REAL.y + REAL.height;
      for (const hide of [
        { x: REAL.x - 1, y: REAL.y - 1, width: REAL.width + 2, height: box.y - REAL.y + 1 },
        { x: REAL.x - 1, y: box.y + box.height, width: REAL.width + 2, height: bottom - box.y - box.height + 1 },
        { x: REAL.x - 1, y: box.y, width: box.x - REAL.x + 1, height: box.height },
        { x: box.x + box.width, y: box.y, width: right - box.x - box.width + 1, height: box.height },
      ]) sheet.box(hide, { color: PAGE, alpha: dim });
      const later = 1 - p(t.legend, 340);
      pen.text("drawn for this lesson", right * small(s), REAL.y - 11, { size: 10, color: INK.comment, align: "end", alpha: 1 - p(t.live, 340) });

      const minutes = lerp(18 * 60 - 12 * 60, DONE_AT, move(t.rest, stops - t.rest, "out")) + 15 * move(t.fifteen, t.live - t.fifteen);
      pen.text(clockAt(minutes), REAL.x, 104, { size: 20, alpha: p(t.rest - 200, 340) * later, color: atMs >= t.live ? INK.good : INK.text });

      const said = during(s, stops + 250, t.fifteen - 200, 340);
      if (said > 0) {
        const note = pen.part(0, 12 * (1 - move(stops + 250, 420, "out")), { alpha: said });
        const text = zack(new Pen([], pen.cx, pen.cy, pen.k), PUSH, { x: REAL.x, y: 124, width: REAL.width, size: 12 });
        const file = text.find("the skill")[0]!;
        const out = move(t.skill, 450, "out") * (1 - move(end.needs - 420, 420, "in"));
        const open = move(t.saved - 120, 450) * (1 - move(end.needs - 800, 340));
        if (out > 0) saved(note.part(file.x + file.width / 2, file.y, { alpha: clamp(out * 3, 0, 1) }), out, open);
        zack(note, PUSH, { x: REAL.x, y: 124, width: REAL.width, size: 12, marks: [{ phrase: "push it", color: INK.good, p: p(t.right, 340) }, { phrase: "the skill", color: INK.note, p: p(t.skill, 340) }] });
      }
      const again = p(t.first, 340) * later;
      if (again > 0) {
        const quote = pen.part(10 * (1 - move(t.first, 400, "out")), 0, { alpha: again });
        zack(quote, HATES, { x: REAL.x, y: 124, width: 260, size: 11 });
      }
    },
  },
);

/** A small file that opens like a folder. */
function saved(pen: Pen, out: number, open: number): void {
  const card = pen.part(0, -46 * out + 6);
  card.box({ x: -26, y: -32, width: 52, height: 64 }, { color: CARD, border: EDGE, radius: 3 });
  for (let i = 0; i < 3; i++) dashes(card, -19, -16 + i * 14, 38, i + 3, clamp(open * 3 - i, 0, 1), { height: 3 });
  card.box({ x: -26, y: -32, width: 52 * (1 - open), height: 64 }, { color: 0x2a2e36, border: EDGE, radius: 3 });
}

export const mockItUpThenShipIt: Record<string, Scene> = {
  "mock-it-up-then-ship-it/1": reactToAPicture,
  "mock-it-up-then-ship-it/2": okPushIt,
};
