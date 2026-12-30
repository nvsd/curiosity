import { clamp, lerp } from "doomed";
import { INK } from "../exhibit-ink";
import { zack } from "./passage";
import { BUTTON, CARD, EDGE, PANEL, type Pen } from "./pen";
import { point } from "./pointer";
import { chance, dashes } from "./props";
import { during, type Scene, scene, type Shot } from "./scene";

const LIMITS = ["3 minutes", "12 turns", "a fixed list"] as const;
const LIMIT = { height: 42, pitch: 150 };
/** Text is larger for its place on a phone, so the limits get all the room there is. */
const limitWidth = ({ isNarrow }: Pick<Shot, "isNarrow">): number => (isNarrow ? 147 : 140);
const lockX = (shot: Pick<Shot, "isNarrow">): number => limitWidth(shot) / 2 - (shot.isNarrow ? 11 : 15);

/** A small padlock. `shut` goes from open (0) to closed (1). */
function lock(pen: Pen, x: number, y: number, shut: number, color: number = INK.text): void {
  const top = y - 4 - 4 * (1 - shut);
  const arc = [x + 4, y, x + 4, top, x + 2.8, top - 3, x, top - 4.2, x - 2.8, top - 3, x - 4, top];
  pen.line(shut < 1 ? arc : [...arc, x - 4, y], { color, width: 1.8 });
  pen.box({ x: x - 6.5, y: y - 1, width: 13, height: 10 }, { color, radius: 2 });
}

const limitX = (i: number): number => (i - 1) * LIMIT.pitch;

/** One of the limits, without its lock. */
function limit(pen: Pen, name: string, width: number, tone?: number): void {
  const { height } = LIMIT;
  pen.box({ x: -width / 2, y: -height / 2, width, height }, { color: PANEL, border: tone ?? EDGE, radius: 5 });
  pen.text(name, -width / 2 + (width > 140 ? 7 : 11), 0, { size: 13, color: tone ?? INK.text });
}

/** A limit falls into place, and its lock clicks shut when it lands. */
function lands(shot: Shot, pen: Pen, i: number, at: number, y: number, alpha = 1): void {
  const { p, move, isStill } = shot;
  const seen = p(at - 300, 180) * alpha;
  if (seen <= 0) return;
  const place = pen.part(limitX(i), y - (isStill ? 0 : 70 * (1 - move(at - 300, 300, "in"))), { alpha: seen });
  limit(place, LIMITS[i]!, limitWidth(shot));
  lock(place, lockX(shot), -2, move(at, 90));
}

/** The agent. It gets a bit longer when it is fast, and a bit flatter when it meets something. */
function agent(pen: Pen, x: number, y: number, { stretch = 0, alpha = 1 }: { stretch?: number; alpha?: number } = {}): void {
  const [width, height] = [20 * (1 + stretch), 20 * (1 - stretch * 0.25)];
  pen.box({ x: x - width / 2, y: y - height / 2, width, height }, { color: INK.good, radius: height / 2, alpha });
}

/** Where the agent walks, and the squares of the cage that is built around it. */
const PATH = 62;
const CELL = 31;
const WALL = -75;
const CAGE = [
  { x: WALL + CELL * 2 }, { x: WALL - CELL * 3 }, { y: PATH + CELL * 1.5 }, { x: WALL + CELL * 3 }, { y: PATH - CELL * 1.5 },
  { x: WALL - CELL * 2 }, { y: PATH + CELL * 0.5 }, { x: WALL - CELL }, { y: PATH - CELL * 0.5 },
] as const;
const EVERY_MS = 400;

const nobodyAsked = scene(
  { limits: "limits", minutes: "Three minutes", turns: "Twelve turns", list: "fixed list", limiting: "Limiting", nerfing: "nerfing", gate: "gate", unasked: "without being asked" },
  {
    draw: (s) => {
      const { pen, t, end, p, move, atMs, isStill } = s;
      const rest = lerp(1, 0.3, p(t.nerfing - 600, 340));
      pen.text("limits", limitX(0) - limitWidth(s) / 2, -146, { size: 20, alpha: p(t.limits, 340) * rest });
      for (const [i, at] of [t.minutes, t.turns, t.list].entries()) lands(s, pen, i, at, -98, rest);

      const hits = t.limiting - 250;
      const leaves = hits - 1900;
      const alpha = p(leaves - 500, 340);
      const [top, bottom] = [PATH - CELL * 2, PATH + CELL * 2];
      const wall = (x: number, at: number, falls = true) => {
        const comes = falls && !isStill ? move(at - 260, 260, "in") : 1;
        pen.box({ x: x - 1.25, y: top - 60 * (1 - comes), width: 2.5, height: bottom - top }, { color: INK.bad, alpha: falls ? p(at - 260, 160) : alpha, radius: 1 });
      };
      wall(WALL, 0, false);
      wall(WALL + CELL, t.gate);
      const named = 1 - p(t.unasked - 200, 300);
      pen.text("nerfing", WALL - 8, top - 16, { size: 16, align: "end", alpha: p(t.nerfing, 340) * lerp(0.3, 1, named) });
      pen.text("gate", WALL + CELL + 8, top - 16, { size: 16, alpha: p(t.gate, 340) * lerp(0.3, 1, named) });
      for (const [i, line] of CAGE.entries()) {
        const at = t.unasked + i * EVERY_MS;
        if ("x" in line) wall(line.x, at);
        else {
          const [from, to] = [WALL - CELL * 3, WALL + CELL * 3];
          const comes = isStill ? 1 : move(at - 260, 260, "in");
          pen.box({ x: from + 60 * (1 - comes), y: line.y - 1.25, width: to - from, height: 2.5 }, { color: INK.bad, alpha: p(at - 260, 160), radius: 1 });
        }
      }

      const stands = WALL - 12;
      const squash = Math.sin(clamp((atMs - hits) / 260, 0, 1) * Math.PI);
      const looks = t.unasked + CAGE.length * EVERY_MS + 100;
      const look = isStill ? 0 : -7 * during(s, looks, looks + 500, 260);
      const x = lerp(-216, stands, move(leaves, hits - leaves, "linear")) + look;
      agent(pen, x + 2.5 * squash, PATH, { stretch: -0.22 * squash, alpha: alpha * Number(end.gate > 0) });
    },
  },
);

const RULE = "When there’s a rule or anything like that, it needs to be highly intentional. It needs to be true no matter what. A gate, a law, anything like that will damage your application if it can ever change.";
const VAGUE = "anything like that";

/** The three limits come back, and one move of the pointer removes them all. */
function removesAll(s: Shot<"read" | "one" | "removed">): void {
  const { pen, t, p, move, atMs } = s;
  if (atMs < t.read - 320 || atMs > t.removed + 2000) return;
  const thrown = t.removed + 260;
  const selected = t.one + 200;
  const isRed = atMs >= selected;
  if (atMs < selected - 30) for (const i of LIMITS.keys()) lands(s, pen, i, t.read + i * 140, 0);
  else {
    const away = move(thrown, 480, "in");
    const group = pen.part(420 * away, -30 * away, { turn: 0.1 * away, alpha: 1 - p(thrown + 260, 220) });
    for (const [i, name] of LIMITS.entries()) limit(group.part(limitX(i), 0), name, limitWidth(s), isRed ? INK.bad : undefined);
    group.trace([-232, 0, 232, 0], move(t.removed, 200), { color: INK.bad, width: 3 });
    // The locks need a moment to notice.
    const falls = move(thrown + 200 + 240, 520, "in");
    const hang = 1 - p(thrown + 760, 200);
    for (const i of LIMITS.keys()) lock(pen.part(limitX(i) + lockX(s), -2 + 210 * falls, { turn: (i - 1) * 0.5 * falls, alpha: hang }), 0, 0, 1, isRed && atMs < thrown ? INK.bad : INK.text);
  }
  const grabs = selected - 620;
  const pulled = clamp((atMs - grabs) / (selected - grabs), 0, 1);
  const drawn = pulled * pulled * (3 - 2 * pulled);
  const box = { x: -232, y: -38, width: 464 * drawn, height: 76 * drawn };
  if (atMs > grabs) {
    const look = { color: INK.string, alpha: 1 - p(selected + 120, 200) };
    pen.box(box, { color: look.color, alpha: 0.12 * look.alpha });
    pen.line([box.x, box.y, box.x + box.width, box.y, box.x + box.width, box.y + box.height, box.x, box.y + box.height, box.x, box.y], look);
  }
  const [ax, ay] = pen.point(-232, -38);
  const [bx, by] = pen.point(232, 38);
  point(s, [{ at: grabs, x: ax, y: ay }, { at: selected, x: bx, y: by, ms: selected - grabs, drag: true }, { at: t.removed, x: bx + 14, y: by + 10, ms: 160, press: true }], undefined, 260);
}

const ROLL = { top: -160, width: 220, height: 310, rows: 15 };

/** A long log on a roll. She pulls it off from the bottom, like a paper towel. */
function pastDecisions(s: Shot<"delete" | "past">): void {
  const { pen, t, p, move, atMs } = s;
  const starts = t.delete - 500;
  const goes = t.past + 80;
  if (atMs < starts || atMs > goes + 1500) return;
  const alpha = p(starts, 260) * (1 - p(goes + 800, 340));
  const length = ROLL.height * move(starts + 200, 900, "out");
  const far = s.isNarrow ? 110 : 260;
  const pull = far * move(goes, 700, "in");
  const sheet = pen.part(0, ROLL.top + pull, { alpha: alpha * (1 - p(goes + 380, 300)) });
  sheet.box({ x: -ROLL.width / 2, y: 0, width: ROLL.width, height: length }, { color: CARD });
  for (let row = 0; row < ROLL.rows; row++) {
    // The last entries come off the roll first.
    const y = length - 14 - row * 20;
    const seen = clamp((y - 12) / 10, 0, 1);
    if (seen <= 0) continue;
    dashes(sheet, -ROLL.width / 2 + 14, y, 34, 3, 1, { color: INK.number, alpha: 0.7 * seen });
    dashes(sheet, -ROLL.width / 2 + 62, y, 80 + 60 * chance(row, 9), row + 20, 1, { alpha: 0.7 * seen });
  }
  pen.box({ x: -ROLL.width / 2 - 8, y: ROLL.top - 13, width: ROLL.width + 16, height: 26 }, { color: BUTTON, border: EDGE, radius: 13, alpha });
  const [x, y] = pen.point(66, ROLL.top + ROLL.height - 16);
  point(s, [{ at: t.past, x, y }, { at: goes + 700, x, y: y + far * pen.k, ms: 700, drag: true, curve: "in" }], undefined, 0);
}

const LAMPS = { rows: 6, columns: 6, everyMs: 335 };

/** The lights of an office, seen from below. They go out one row at a time. */
function office({ pen, p }: Shot, from: number, off: number): void {
  const on = p(from, 500);
  if (on <= 0) return;
  for (let row = 0; row < LAMPS.rows; row++) {
    const lit = on * (1 - p(off + row * LAMPS.everyMs, 140));
    for (let column = 0; column < LAMPS.columns; column++) {
      const [x, y] = [(column - 2.5) * 74, (row - 2.5) * 56];
      pen.box({ x: x - 27, y: y - 7, width: 54, height: 14 }, { color: 0xfff1cf, alpha: 0.08 * lit, radius: 7 });
      pen.box({ x: x - 22, y: y - 2.5, width: 44, height: 5 }, { color: 0xfff1cf, alpha: 0.62 * lit, radius: 2.5 });
    }
  }
}

const OUT_MS = 1300;

const deleteThem = scene(
  { rule: "rule", twice: "Twice", was: "that was", read: "read", one: "one change", removed: "removed", delete: "Delete the log", past: "past decisions", agents: "agents now", list: "no list", here: "here", keep: "keep", now: "now", nothing: "Nothing", let: "let you know" },
  {
    endsAlone: true,
    draw: (s) => {
      const { pen, t, end, p, move, atMs, room, controls, isStill } = s;
      const quoted = during(s, t.rule, t.read - 700, 340);
      if (quoted > 0) {
        const green = p(end.was - 100, 340);
        const twice = move(t.twice, 340, "out") * (1 - green);
        const line = { phrase: VAGUE, color: INK.comment, p: twice, isLine: true };
        zack(pen, RULE, {
          x: -222, y: -74, width: 444, size: 16, alpha: quoted, rest: lerp(1, 0.3, green),
          marks: [line, { ...line, after: RULE.lastIndexOf(VAGUE) }, { phrase: "true no matter what", color: INK.good, p: green }],
        });
      }
      removesAll(s);
      pastDecisions(s);

      // The way out, from the left of the stage to past the edge of the window.
      const gone = (room.width - pen.cx) / pen.k + 40;
      const runs = clamp((atMs - t.list) / 800, 0, 1);
      if (atMs > t.agents - 100 && runs < 1) agent(pen, isStill ? -200 : lerp(-200, gone, runs * runs), 0, { stretch: isStill ? 0 : 0.9 * runs, alpha: p(t.agents, 340) * (isStill ? 1 - p(t.list, 500) : 1) });

      const { x, y } = controls.play;
      point(s, [{ at: t.here + 1350, x, y, ms: 1200 }, { at: t.keep + 480, x: x + 30, y: y - 76, ms: 420 }, { at: t.now + 420, x: x + 23, y: y - 60, ms: 260 }], { x: room.width + 30, y: room.height * 0.4 }, 120);

      office(s, t.now + 700, t.nothing);
    },
    controls: ({ t, p, atMs }) => ({
      alpha: p(t.here - 500, 500) * (1 - p(t.now + 540, 400)),
      ...(atMs > t.here + 1200 && atMs < t.keep + 100 && { lit: "play" as const }),
    }),
    words: ({ t, atMs }) => ({ out: clamp((atMs - t.let) / OUT_MS, 0, 1) }),
  },
);

export const removeLawsAndGates: Record<string, Scene> = {
  "remove-laws-and-gates/1": nobodyAsked,
  "remove-laws-and-gates/2": deleteThem,
};
