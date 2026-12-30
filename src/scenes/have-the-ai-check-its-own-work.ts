import { clamp, lerp } from "doomed";
import { INK } from "../exhibit-ink";
import { passage, zack } from "./passage";
import { CARD, EDGE, PANEL, type Pen } from "./pen";
import { point } from "./pointer";
import { check, cursor, dashes, player, playSign } from "./props";
import { during, type Scene, scene } from "./scene";

const LOOKED = "Nobody has opened the live site to look yet [...]";
const PLAIN = "[...] Doesn’t have any styling.";
const RING = Array.from({ length: 73 }, (_, i) => [Math.sin((i * Math.PI) / 36) * 128, -Math.cos((i * Math.PI) / 36) * 128]).flat();

const saysItIsDone = scene(
  { complete: "complete", watched: "watched", done: "done", live: "live", detail: "detail", looked: "looked", found: "Zack found", looking: "looking", before: "before" },
  {
    startsAlone: true,
    pictures: ["zack-md-style-0", "zack-md-style-1", "zack-md-style-2", "zack-md-style-3"],
    draw: (s) => {
      const { pen, t, end, atMs, p, move } = s;
      // The check is well made, and slightly too pleased.
      const big = pen.part(0, 0, { alpha: 1 - p(t.done + 250, 800) });
      big.circle(0, 0, 128, { color: INK.good, alpha: 0.1 * p(t.complete + 350, 350) });
      big.trace(RING, p(t.complete - 60, 520), { color: INK.good, width: 7 });
      check(big, 0, 4, 130, p(t.complete + 340, 300, "out"), { width: 11 });

      const cut = atMs >= t.looking;
      if (!cut) {
        const color = atMs < t.looked ? INK.good : INK.bad;
        pen.text("new pages", -210, -120, { size: 20, color: INK.comment, alpha: p(t.live - 500, 340) });
        const glow = 1 - p(t.looked, 1100);
        const x = -210 + pen.widthOf(11, 20);
        if (atMs >= t.looked) pen.box({ x: x - 6, y: -136, width: pen.widthOf(4, 20) + 12, height: 32 }, { color: INK.bad, alpha: 0.28 * glow, radius: 3 });
        pen.text("live", x, -120, { size: 20, color, alpha: p(t.live, 340) });

        const told = pen.part(0, 14 * (1 - move(t.detail, 420, "out")), { alpha: p(t.detail, 340) });
        told.text("Claude", -210, -58, { size: 11, color: INK.comment });
        passage(told, `“${LOOKED}”`, { x: -210, y: -44, width: 430, size: 14 });

        const from = end.detail + 300;
        const seconds = Math.round(240 * p(from, 1500));
        pen.text(`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`, -210, 40, { size: 20, alpha: p(from - 200, 200) });
        const lands = from + 1500;
        zack(pen.part(0, 14 * (1 - move(lands, 300, "out")), { alpha: p(lands, 200) }), PLAIN, { x: -210, y: 70, width: 430, size: 16 });
      } else {
        const page = { x: -220, y: -138, width: 440, height: 275 };
        const steps = [0, t.before, t.before + 420, t.before + 840];
        for (const [i, at] of steps.entries()) {
          if (i === 0 ? atMs < steps[1]! + 300 : atMs >= at && atMs < (steps[i + 1] ?? Infinity) + 300) pen.picture(s.media(`zack-md-style-${i}`), page, { alpha: i === 0 ? 1 : p(at, 160) });
        }
      }
    },
    controls: ({ t, p, move, atMs, durationMs }) => {
      const real = atMs / durationMs;
      return { alpha: 1 - p(t.done + 1600, 400), ratio: lerp(real, 1, move(t.complete, 700) * (1 - move(t.done, 700))), finish: p(t.complete + 560, 200) * (1 - p(t.done, 400)) };
    },
  },
);

/** One of the four windows. Its place is its middle. */
const WINDOW = { width: 196, height: 128 };
const ENGLISH = ["Your notes", "New note", "Settings", "Sign out"];
const SPANISH = ["Tus notas", "Nota nueva", "Ajustes", "Salir"];

function browser(pen: Pen, width: number, tone: { page: number; edge: number }): Pen {
  pen.box({ x: -width / 2, y: -WINDOW.height / 2, width, height: WINDOW.height }, { color: tone.page, border: tone.edge, radius: 6 });
  for (let i = 0; i < 3; i++) pen.circle(-width / 2 + 11 + i * 8, -WINDOW.height / 2 + 10, 2.2, { color: tone.edge });
  return pen;
}

/** The held frame of the film is 1920 by 1080. These are places in it. */
const HELD = { box: { x: 242.5, y: 325, width: 23.5, height: 23 }, status: { x: 1484, y: 49, width: 102, height: 37 } };
const VIEWS = { all: [960, 540, 1], list: [445, 252, 3.05], both: [915, 398, 1.36], fourth: [440, 292, 3.3] } as const;
const FILM = { width: 460, height: 258.75, y: -26 };
/** The status changes 2.5 seconds into the clip, and she stops it just after. */
const CLIP_MS = 2750;

const stopTheFilm = scene(
  {
    checks: "checks", theme: "light theme", narrow: "narrow window", spanish: "Spanish", search: "search", empty: "empty page", fixed: "fixed", handed: "handed",
    pictures: "pictures", films: "films", list: "list", show: "show", stop: "Stop", up: "up", done: "done", that: "that", code: "code", test: "the test passed", last: "list", ask: "ask", volunteer: "volunteer",
  },
  {
    pictures: [...Array.from({ length: 36 }, (_, i) => `bwf-${String(i).padStart(3, "0")}`), "bwf-done"],
    draw: (s) => {
      const { pen, t, atMs, p, move, room } = s;
      const windows = p(t.checks - 300, 400) * (1 - p(t.handed - 100, 340));
      if (windows > 0) {
        const lit = [t.theme, t.narrow, t.spanish, t.search];
        for (const [i, at] of lit.entries()) {
          const wasFound = i === 1 ? p(t.empty - 260, 300) : 0;
          const others = p(t.empty - 260, 300) * 0.7;
          const alpha = lerp(0.3, 1, p(at - 100, 300)) * (1 - (i === 1 ? 0 : others));
          const place = pen.part(i % 2 ? 106 : -106, i < 2 ? -78 : 78, { alpha: windows * alpha });
          const squeezed = i === 1 ? move(at, 500) : 0;
          const width = lerp(WINDOW.width, 92, squeezed);
          browser(place, width, { page: PANEL, edge: EDGE });
          const left = -width / 2 + 12;
          if (i === 0) {
            const light = move(at, 600);
            if (light > 0) place.box({ x: -width / 2, y: -WINDOW.height / 2, width: width * light, height: WINDOW.height }, { color: 0xf4f3ee, radius: 6 });
            for (let row = 0; row < 5; row++) dashes(place, left, -34 + row * 20, row === 0 ? 80 : 160, row + 2, 1, { color: light > 0.6 ? 0x33363c : INK.comment, height: row === 0 ? 6 : 4 });
          } else if (i === 1) {
            // The lines wrap when the window gets thin. Then there is nothing at all, until it is fixed.
            const gone = wasFound * (1 - Number(atMs >= t.fixed));
            for (let row = 0; row < 6; row++) {
              const back = move(t.fixed + row * 80, 300, "out");
              const seen = atMs >= t.fixed ? p(t.fixed + row * 80, 200) : 1 - gone;
              const isExtra = row === 2 || row === 4;
              dashes(place, left, -36 + row * 17 - (atMs >= t.fixed ? 16 * (1 - back) : 0), isExtra ? 40 : width - 24, row + 9, 1, { alpha: 0.8 * seen * (isExtra ? squeezed : 1), height: row === 0 ? 6 : 4 });
            }
            if (atMs >= t.empty - 200 && atMs < t.fixed) cursor(place, left, -34, 13, atMs - t.empty + 200);
          } else if (i === 2) {
            for (const [row, word] of ENGLISH.entries()) {
              const turned = p(at + row * 160, 200);
              place.text(word, left, -32 + row * 25, { size: 12, alpha: 1 - turned });
              place.text(SPANISH[row]!, left, -32 + row * 25, { size: 12, alpha: turned });
            }
          } else {
            const typed = "tie".slice(0, Math.floor(clamp((atMs - at) / 170, 0, 3)));
            place.box({ x: left, y: -43, width: width - 24, height: 22 }, { color: CARD, border: EDGE, radius: 4 });
            place.text(typed || "Search", left + 7, -32, { size: 11, color: typed ? INK.text : INK.comment });
            for (let row = 0; row < 4; row++) {
              const isKept = row === 1;
              const y = isKept ? lerp(18, 0, move(at + 560, 300)) : row * 18;
              dashes(place, left, -4 + y, 150, row + 40, 1, { alpha: isKept ? 0.8 : 0.8 * (1 - p(at + 380, 260)) });
            }
          }
        }
      }

      // What it handed back.
      const things = [["3", "pictures", t.pictures], ["2", "films", t.films], ["1", "list", t.list]] as const;
      const opens = t.show + 60;
      const away = 1 - p(opens, 300);
      for (const [i, [count, name, at]] of things.entries()) {
        const row = pen.part(-70, -50 + i * 46 + 10 * (1 - move(at - 60, 380, "out")), { alpha: p(at - 60, 300) * away });
        row.text(count, 0, 0, { size: 20, color: INK.number });
        row.text(name, 26, 0, { size: 20 });
        if (i === 1) playSign(row, 26 + pen.widthOf(6, 20) + 20, 0, 14, false, { alpha: p(t.show - 700, 300) });
      }

      const open = move(opens, 600);
      const starts = t.stop - CLIP_MS;
      const small = move(t.code, 700);
      const leaves = 1 - p(t.ask, 400);
      if (atMs >= opens && leaves > 0) {
        const scale = lerp(1, 0.44, small) * lerp(0.12, 1, open);
        const film = pen.part(lerp(0, 230 - (FILM.width / 2) * 0.44, small), lerp(FILM.y + 22 * (1 - open), -192 + (FILM.height / 2) * 0.44, small), { scale, alpha: p(opens, 200) * leaves });
        // The camera: down the list, over to the status, and back to what isn't checked.
        const turns = [[t.up - 60, 900, VIEWS.list], [t.done - 640, 640, VIEWS.both], [t.that - 760, 720, VIEWS.fourth]] as const;
        let [x, y, zoom]: number[] = [...VIEWS.all];
        for (const [at, ms, to] of turns) {
          const on = move(at, ms);
          x = lerp(x!, to[0], on);
          y = lerp(y!, to[1], on);
          zoom = lerp(zoom!, to[2], on);
        }
        const unit = (FILM.width / 1920) * zoom!;
        const frame = clamp(Math.floor(((atMs - starts) / 1000) * 12), 0, 35);
        const isHeld = atMs >= t.stop;
        const picture = { x: -x! * unit, y: -y! * unit, width: 1920 * unit, height: 1080 * unit };
        film.picture(s.media(isHeld ? "bwf-done" : `bwf-${String(frame).padStart(3, "0")}`), picture);
        const spot = ({ x: bx, y: by, width, height }: typeof HELD.box) => ({ x: (bx - x!) * unit, y: (by - y!) * unit, width: width * unit, height: height * unit });

        const says = p(t.done, 340) * (1 - p(t.that - 700, 300));
        if (says > 0) {
          const place = spot(HELD.status);
          film.box(place, { color: INK.good, alpha: 0.24 * says, radius: 2 });
          film.box({ x: place.x, y: place.y + place.height, width: place.width, height: 2 }, { color: INK.good, alpha: says });
        }
        const dim = p(t.that - 60, 340) * 0.72;
        const line = spot({ x: 236, y: 317, width: 384, height: 39 });
        const half = [FILM.width / 2, FILM.height / 2] as const;
        film.box({ x: -half[0], y: -half[1], width: FILM.width, height: line.y + half[1] }, { color: 0x000000, alpha: dim });
        film.box({ x: -half[0], y: line.y + line.height, width: FILM.width, height: half[1] - line.y - line.height }, { color: 0x000000, alpha: dim });
        film.box({ x: line.x + line.width, y: line.y, width: half[0] - line.x - line.width, height: line.height }, { color: 0x000000, alpha: dim });
        film.box({ x: -half[0], y: line.y, width: line.x + half[0], height: line.height }, { color: 0x000000, alpha: dim });
        const empty = p(t.that, 200);
        if (empty > 0) {
          const { x: bx, y: by, width, height } = spot(HELD.box);
          film.box({ x: bx, y: by, width, height }, { color: INK.bad, alpha: 0.22 * empty, radius: 3.5 });
          film.line([bx, by, bx + width, by, bx + width, by + height, bx, by + height, bx, by], { color: INK.bad, width: 3, alpha: empty });
        }
        film.frame({ x: -half[0], y: -half[1], width: FILM.width, height: FILM.height }, room);
        if (isHeld) film.line([-half[0], -half[1], half[0], -half[1], half[0], half[1], -half[0], half[1], -half[0], -half[1]], { color: INK.comment, width: 1.5, alpha: p(t.stop, 200) });
      }

      const bar = during(s, opens + 500, t.up - 100, 300);
      if (bar > 0) {
        const at = pen.part(0, 0, { alpha: bar });
        const seen = clamp((Math.min(atMs, t.stop) - starts) / CLIP_MS, 0, 1);
        player(at, { y: 134, width: FILM.width, ratio: 0.1 + 0.05 * seen, isPlaying: atMs >= starts && atMs < t.stop });
      }
      if (atMs < t.stop - 1200) {
        const [px, py] = pen.point(-70 + 26 + pen.widthOf(6, 20) + 20, -4);
        point(s, [{ at: t.show, x: px, y: py, press: true }]);
      } else {
        const [px, py] = pen.point(-FILM.width / 2 + 22, 134);
        point(s, [{ at: t.stop, x: px, y: py, press: true }]);
      }

      const passed = p(t.test, 180) * (1 - p(t.volunteer, 500));
      pen.text("tests", -210, 0, { size: 16, alpha: passed });
      pen.text("passed", -210 + pen.widthOf(7, 16), 0, { size: 16, color: INK.good, alpha: passed });
      const slid = move(t.last - 120, 620, "out");
      if (slid > 0) {
        const row = pen.part(lerp(60, -210, slid), lerp(-110, 52, slid), { alpha: p(t.last - 120, 260) });
        row.box({ x: 0, y: -9, width: 18, height: 18 }, { color: CARD, border: INK.bad, borderWidth: 2.5, radius: 3 });
        passage(row, "It works when the host is offline", { x: 30, y: -pen.lineOf(15) / 2, width: 400, size: 15, color: INK.bad });
      }
    },
  },
);

export const haveTheAiCheckItsOwnWork: Record<string, Scene> = {
  "have-the-ai-check-its-own-work/1": saysItIsDone,
  "have-the-ai-check-its-own-work/2": stopTheFilm,
};
