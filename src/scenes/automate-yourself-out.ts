import { clamp, lerp } from "doomed";
import { INK } from "../exhibit-ink";
import { zack } from "./passage";
import { CARD, EDGE, PANEL, type Pen, type Rect } from "./pen";
import { drawHand, handAt } from "./pointer";
import { chance, check, dashes } from "./props";
import { during, type Scene, scene, type Shot } from "./scene";

/** The button is as large as the real one, which is there while the lesson waits. */
const BUTTON = { width: 88.6, height: 40, y: 24, color: 0xcf3d12 };
const BOX = { width: 320, height: 150 };

function drawButton({ pen }: Shot, x: number, y: number, turn = 0): void {
  const { shapes } = pen;
  const at = pen.part(0, 0);
  const [w, h] = [BUTTON.width / pen.k, BUTTON.height / pen.k];
  const place = at.part((x - pen.cx) / pen.k, (y - pen.cy) / pen.k, { turn });
  place.box({ x: -w / 2, y: -h / 2, width: w, height: h }, { color: BUTTON.color, radius: 6 / pen.k });
  shapes.push({ x, y: y - 11, text: "Approve", size: "md", align: "center", color: 0xffffff });
}

/** The box that asks. It comes from below the window, and goes back there. */
function askBox(shot: Shot, up: number, hasButton: boolean): void {
  if (up <= 0) return;
  const { pen, room } = shot;
  const below = ((room.height - pen.cy) / pen.k + BOX.height) * (1 - up);
  const box = pen.part(0, below);
  box.box({ x: -BOX.width / 2, y: -BOX.height / 2, ...BOX }, { color: CARD, border: EDGE, radius: 10, shadow: "lg" });
  box.text("Approve the next sentence?", 0, -34, { size: 16, align: "center" });
  if (hasButton) drawButton(shot, ...box.point(0, BUTTON.y));
}

const COUNT = 19;
const PITCH = 13.4;
const TOP = -98;
const PILE = { x: -232, width: 262 };
const SITE = { x: 62, width: 170 };
/** The entry that goes first. Its button hopes for something. */
const FIRST = 7;

interface Row {
  x: number;
  y: number;
  width: number;
  seed: number;
  alpha?: number;
}
const entry = (pen: Pen, { x, y, width, seed, alpha = 1 }: Row): void => {
  pen.box({ x, y: y - 5.6, width, height: 11.2 }, { color: PANEL, alpha, radius: 2 });
  dashes(pen, x + 6, y, width * (0.62 + 0.3 * chance(seed, 5)), seed, 1, { height: 3.4, alpha: 0.85 * alpha });
};
/** A small `Approve` button. Its word is only there where people can read it. */
const small = (pen: Pen, x: number, y: number, { alpha = 1, turn = 0, isBright = false, size = 1 } = {}): void => {
  const at = pen.part(x, y, { alpha, turn });
  const [w, h] = [52 * size, 11 * size];
  at.box({ x: -w / 2, y: -h / 2, width: w, height: h }, { color: isBright ? 0x3a4049 : CARD, border: isBright ? INK.text : EDGE, borderWidth: 1, radius: 2.5 });
  if (h * pen.k >= 14) at.text("Approve", 0, 0, { size: size > 1 ? 11 : 8, align: "center", color: isBright ? INK.text : INK.comment });
};
const lean = (row: number): number => (row - COUNT) * 0.55 + chance(row, 1) * 2.4;

const waiting = scene(
  { before: "Before", approval: "approval", never: "Never", first: "first version", zack: "zack.md", every: "every", hand: "hand", next: "By the next", nineteen: "19", none: "None", person: "person" },
  {
    draw: (s) => {
      const { pen, t, atMs, p, move } = s;
      askBox(s, move(t.approval - 420, 450, "out") * (1 - move(t.never - 180, 560, "in")), atMs < askTimes(s).from || atMs >= askTimes(s).to);

      const list = 1 - p(t.next - 500, 400);
      for (let i = 0; i < 4; i++) {
        const came = move(t.first - 200 + i * 130, 420, "out");
        const row = pen.part(0, -84 + i * 52 + 24 * (1 - came), { alpha: p(t.first - 200 + i * 130, 300) * list });
        row.box({ x: -200, y: -18, width: 400, height: 36 }, { color: PANEL, radius: 4 });
        dashes(row, -184, 0, 150 + 70 * chance(i, 2), i + 3, 1, { height: 5 });
        const checked = i === 0 ? t.every - 60 : i === 1 ? t.hand - 60 : Infinity;
        small(row, 142, 0, { size: 1.75, alpha: 1 - 0.65 * p(checked, 200) });
        check(row, 84, 0, 16, p(checked, 260, "out"));
      }

      // They land faster and faster.
      const landsAt = (i: number) => t.nineteen + 260 - 1900 * (1 - Math.sqrt(i / (COUNT - 1)));
      let landed = 0;
      for (let i = 0; i < COUNT; i++) {
        const row = COUNT - 1 - i;
        const at = landsAt(i);
        if (atMs >= at) landed++;
        const alpha = p(at - 200, 120);
        if (alpha <= 0) continue;
        const x = PILE.x + lean(row);
        const y = TOP + row * PITCH - 18 * (1 - move(at - 200, 200, "in"));
        entry(pen, { x, y, width: PILE.width, seed: row, alpha });
        small(pen, x + PILE.width - 30, y, { alpha, isBright: row === FIRST && atMs >= t.person });
      }
      if (landed > 0) counts(pen, landed, { sent: 0, site: p(t.none - 300, 340), color: INK.bad });
    },
    controls: ({ t, p, move, durationMs }) => ({
      alpha: 0.3 * p(t.approval, 400) * (1 - p(t.never + 400, 400)),
      ratio: lerp(t.approval, t.never, move(t.never - 180, 300)) / durationMs,
      isPlaying: false,
    }),
    ask: { label: "Approve", during: askTimes, place: ({ pen }) => buttonPlace(pen), says: "Never mind.", instead: "Thank you." },
  },
);

/** The button works from when the box is there until she gives up. */
function askTimes({ t }: Shot<"approval" | "never">): { from: number; to: number } {
  return { from: t.approval + 60, to: t.never - 180 };
}
function buttonPlace(pen: Pen): Rect {
  const [x, y] = pen.point(0, BUTTON.y);
  return { x: x - BUTTON.width / 2, y: y - BUTTON.height / 2, width: BUTTON.width, height: BUTTON.height };
}

/** The two numbers above the pile and the page. */
function counts(pen: Pen, left: number, { sent, site, color }: { sent: number; site: number; color: number }): void {
  pen.text("waiting", PILE.x, TOP - 24, { size: 12, color: INK.comment });
  pen.text(String(left), PILE.x + pen.widthOf(9, 12), TOP - 24, { size: 16 });
  if (site <= 0) return;
  pen.box({ x: SITE.x, y: TOP - 10, width: SITE.width, height: COUNT * PITCH + 8 }, { color: PANEL, border: EDGE, borderWidth: 1, radius: 5, alpha: site });
  pen.text("on the site", SITE.x, TOP - 24, { size: 12, color: INK.comment, alpha: site });
  pen.text(String(sent), SITE.x + SITE.width, TOP - 24, { size: 16, align: "end", color, alpha: site });
}

const ASKS = "I’ll unblock you. How can we make it so this doesn’t block you next time?";

const noButton = scene(
  { this: "this", unblock: "Unblock it once", fix: "fix", own: "own", was: "delay was", zack: "Zack", fine: "fine", approval: "approval", dont: "don't", stay: "stay" },
  {
    draw: (s) => {
      const { pen, t, atMs, p, move, room } = s;
      const seen = 1 - p(t.approval - 1300, 500);
      if (seen > 0) {
        const all = pen.part(0, 30, { alpha: seen });
        const crosses = t.own + 1150;
        const wentFirst = move(t.unblock + 380, 700);
        const across = move(crosses, 800);
        const sent = atMs >= crosses ? Math.round(lerp(1, COUNT, across)) : Number(atMs >= t.unblock + 900);
        counts(all, COUNT - sent, { sent, site: 1, color: sent === 0 ? INK.bad : sent === COUNT ? INK.good : INK.text });
        for (let row = 0; row < COUNT; row++) {
          const isFirst = row === FIRST;
          const goes = isFirst ? wentFirst : across;
          // The first one is at the top of the page. The others keep their order under it.
          const slot = isFirst ? 0 : row < FIRST ? row + 1 : row;
          const from = isFirst || row > FIRST ? row : row + move(t.unblock + 800, 400);
          const x = lerp(PILE.x + lean(row), SITE.x + 6, goes);
          entry(all, { x, y: lerp(TOP + from * PITCH, TOP + slot * PITCH, goes), width: lerp(PILE.width, SITE.width - 12, goes), seed: row });
          const right = PILE.x + lean(row) + PILE.width - 30;
          if (isFirst) {
            const done = p(t.unblock, 160);
            small(all, lerp(right, SITE.x + SITE.width - 36, wentFirst), lerp(TOP + row * PITCH, TOP, wentFirst), { alpha: 1 - done, isBright: true });
            check(all, lerp(right, SITE.x + SITE.width - 20, wentFirst), lerp(TOP + row * PITCH, TOP, wentFirst), 9, p(t.unblock, 240, "out"), { width: 2 });
            continue;
          }
          // All the buttons come loose, the lowest first.
          const falls = move(t.own + (COUNT - 1 - row) * 30, 480, "in");
          if (falls < 1) small(all, right + 6 * falls * (chance(row, 7) - 0.5), TOP + from * PITCH + 460 * falls, { turn: falls * (chance(row, 4) - 0.5) * 0.9 });
        }
        const drifts = clamp((atMs - t.fine - 100) / 2600, 0, 1);
        const label = p(t.was + 200, 340) * (1 - clamp(drifts * 4 - 3, 0, 1));
        all.text("Zack", lerp(-22, -216, s.isStill ? 0 : drifts), 30, { size: 12, color: INK.string, alpha: label });
      }
      const says = during(s, t.this, t.own + 900, 340);
      zack(pen.part(0, 12 * (1 - move(t.this, 400, "out")), { alpha: says }), ASKS, {
        x: PILE.x, y: -190, width: 464, size: 15,
        marks: [
          { phrase: "I’ll unblock you.", color: INK.good, p: p(t.unblock, 300) },
          { phrase: "doesn’t block you next time", color: INK.good, p: p(t.fix, 300) },
        ],
      });

      // The last button. She does it herself.
      const grabs = t.dont + 40;
      const holds = grabs + 850;
      const drops = holds + 400;
      const closes = drops + 950;
      askBox(s, move(t.approval - 420, 450, "out") * (1 - move(closes, 560, "in")), atMs < grabs);
      if (atMs < grabs - 900) return;
      const button = buttonPlace(pen);
      const corner = { x: button.x + button.width - 8, y: button.y + button.height - 8 };
      const edge = { x: corner.x + 46 * Math.min(1, pen.k), y: room.height - 34 };
      const stops = [{ at: grabs, ...corner }, { at: holds, ...edge, ms: holds - grabs - 60, drag: true }, { at: drops, ...edge, ms: 10, drag: true }];
      const hand = handAt(s, stops, undefined, 250);
      if (atMs >= grabs) {
        const falls = p(drops, 420, "in");
        const [bx, by] = [hand.x + 8 - button.width / 2, hand.y + 8 - button.height / 2];
        if (falls < 1) drawButton(s, atMs < drops ? bx : edge.x + 8 - button.width / 2, (atMs < drops ? by : edge.y + 8 - button.height / 2) + 120 * falls, 0);
      }
      drawHand(s, hand);
    },
  },
);

export const automateYourselfOut: Record<string, Scene> = {
  "automate-yourself-out/1": waiting,
  "automate-yourself-out/2": noButton,
};
