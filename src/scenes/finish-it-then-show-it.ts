import { clamp, lerp } from "doomed";
import { INK } from "../exhibit-ink";
import { flow, type Mark, passage, zack } from "./passage";
import { PAGE, Pen } from "./pen";
import { point } from "./pointer";
import { chance, player, playSign } from "./props";
import { during, type Scene, scene } from "./scene";

/** The page, 1280 by 800, and the pieces of the row under its legend. */
const SHOT = { width: 1280, height: 800 };
const SHEET = { x: -230, y: -178, width: 460, height: 287.5 };
const PAPER = 0x101116;
const ROW = { y: 255, height: 26 };
const PIECES = [["week", 450, 134], ["hours", 590, 40], ["commits", 643, 106], ["pulls", 755, 158], ["lines", 918, 152]] as const;
/** How much room an icon needs, and which pieces get one. */
const ICON_ROOM = 21;
const HAS_ICON = ["hours", "commits", "pulls"];

const curve = (cx: number, cy: number, r: number, from = 0, to = 1): number[] =>
  Array.from({ length: 25 }, (_, i) => (from + ((to - from) * i) / 24) * Math.PI * 2).flatMap((a) => [cx + Math.sin(a) * r, cy - Math.cos(a) * r]);
/** A clock, a commit and a pull request, on a grid of 16. */
const ICONS: Record<string, number[][]> = {
  hours: [curve(8, 8, 6.3), [8, 4.5, 8, 8, 10.4, 9.6]],
  commits: [curve(8, 8, 3), [1, 8, 5, 8], [11, 8, 15, 8]],
  pulls: [curve(4, 3.5, 1.8), curve(4, 12.5, 1.8), curve(12, 12.5, 1.8), [4, 5.3, 4, 10.7], [12, 10.7, 12, 6, 11.3, 4.3, 9.5, 3.5, 7.6, 3.5], [9.4, 1.6, 7.5, 3.5, 9.4, 5.4]],
};

const oneMoreMinute = scene(
  { alone: "left", looked: "Zack looked", minute: "one more", icons: "icons", wrong: "wrong" },
  {
    pictures: ["zack-md-new", ...PIECES.map(([name]) => `zack-md-${name}`)],
    draw: (s) => {
      const { pen, t, p, move, room } = s;
      const near = move(t.minute, 1200) * (1 - move(t.wrong, 1000));
      const zoom = lerp(1, 1.78, near);
      const u = (SHEET.width / SHOT.width) * zoom;
      const [cx, cy] = [lerp(640, 795, near), lerp(400, 268, near)];
      const middle = SHEET.y + SHEET.height / 2;
      const page = pen.part(-cx * u, middle - cy * u, { scale: u, alpha: p(0, 400) });
      page.picture(s.media("zack-md-new"), { x: 0, y: 0, ...SHOT });

      const lands = HAS_ICON.map((_, i) => t.icons + i * 150);
      if (s.atMs >= t.icons - 200) {
        page.box({ x: 446, y: ROW.y - 2, width: 660, height: ROW.height + 4 }, { color: PAPER });
        let made = 0;
        for (const [name, x, width] of PIECES) {
          const at = HAS_ICON.indexOf(name);
          if (at >= 0) {
            const drop = move(lands[at]! - 260, 260, "in");
            const icon = page.part(x + made * ICON_ROOM - 1, ROW.y + ROW.height / 2 - 8 - 26 * (1 - drop), { alpha: p(lands[at]! - 260, 140) });
            for (const line of ICONS[name]!) icon.line(line, { color: 0x9ea2a9, width: 1.5 * u * pen.k });
            made += move(lands[at]! - 260, 260);
          }
          page.picture(s.media(`zack-md-${name}`), { x: x + made * ICON_ROOM, y: ROW.y, width, height: ROW.height });
        }
      }
      // Left alone. Nobody has been here for a while.
      const lonely = p(t.alone, 2000) * (1 - p(t.looked, 500));
      pen.box(SHEET, { color: PAGE, alpha: 0.4 * lonely });
      pen.frame(SHEET, room);
      for (let i = 0; i < 9; i++) {
        const falls = move(t.alone + i * 170, 1500, "out");
        const x = SHEET.x + 20 + 420 * chance(i, 3) + 10 * Math.sin(falls * 4 + i);
        pen.circle(x, SHEET.y - 1.4 - 46 * (1 - falls), 1 + chance(i, 9) * 0.9, { color: INK.comment, alpha: p(t.alone + i * 170, 400) * (1 - p(t.looked, 500)) });
      }
      const says = during(s, t.minute + 900, t.wrong - 200, 340);
      zack(pen.part(0, 12 * (1 - move(t.minute + 900, 400, "out")), { alpha: says }), "Probably need icons next to the metadata under the project legend", { x: -230, y: 122, width: 460, size: 14 });
    },
  },
);

const NOTES = [
  "No text besides doomed",
  "Let’s go with real edited free videos with effects on them",
  "This went super hard",
  "Do more of the split screen stuff with the mirrored dancers",
  "Remove the face and instead of clips for the blast beats replace with twitching dancers and stuff with it keep the end though.",
];
const NAMES = "Don’t do a monster or anything cheesy. We just want to do more creepy or unsettling like Blair Witch Project, hereditary, the strangers, etc.";
const LAST = "Ok now review and research against horror trailers and stuff like that. Let’s start to master and finish everything up";
const TEXT = { x: -225, width: 450, size: 14 };
const TITLES = ["Blair Witch Project", "hereditary", "the strangers"];

/** The film here is 13 seconds of the real one, at 12 pictures a second: 84 of the dancers, and 72 of the ending. */
const FPS = 12;
const DANCERS = 84;
const ENDING = 72;
/** The picture it stops on, both times. */
const FROZEN = 55;
/** It goes on to the ending after this one. */
const CUT = 75;
const BACK = 24;
const frameOf = (at: number): string => (at < DANCERS ? `doomed-film-a-${String(at).padStart(3, "0")}` : `doomed-film-b-${String(at - DANCERS).padStart(3, "0")}`);

const theFilm = scene(
  {
    film: "film", example: "example", monster: "monster film", named: "named", some: "some", notes: "notes", look: "look", twitching: "(Twitching", moving: "Moving", on: "on",
    these: "Some of these", cut: "cut", keep: "keep", like: "like", finished: "The finished", later: "minutes later", hooray: "Hooray",
  },
  {
    pictures: ["zack-md-new", "doomed-logo", ...Array.from({ length: DANCERS + ENDING }, (_, i) => frameOf(i))],
    draw: (s) => {
      const { pen, t, end, atMs, p, move, room, isNarrow } = s;
      pen.picture(s.media("zack-md-new"), SHEET, { alpha: 1 - p(t.film - 900, 1000) });
      const logo = during(s, t.film, t.example + 300, 900);
      if (logo > 0) pen.picture(s.media("doomed-logo"), { x: -170, y: -106 + 34 * (1 - move(t.film, 1500, "out")), width: 340, height: 212.5 }, { alpha: logo });
      const gone = move(t.named - 100, 450, "in");
      pen.part(-520 * gone, 0, { alpha: p(t.monster, 300) * (1 - gone) }).text("a monster film", 0, 0, { size: 28, align: "center" });

      const names = during(s, t.named + 260, t.notes - 700, 340);
      const marks = TITLES.map((phrase, i): Mark => ({ phrase, color: INK.good, p: p(t.some + 900 + i * 300, 300) }));
      if (names > 0) zack(pen.part(0, 14 * (1 - move(t.named + 260, 400, "out")), { alpha: names }), NAMES, { ...TEXT, size: 16, y: -70, marks });

      // The notes come from below and push the others up.
      const comes = [0, 1100, 1950, 2550, 4700].map((after) => t.notes + after);
      const isBack = atMs >= t.these - 500;
      const seen = isBack ? during(s, t.these - 300, end.like + 200, 340) : 1 - p(t.look - 1250, 340);
      if (seen > 0 && (isBack || atMs >= comes[0]! - 450)) {
        const line = pen.lineOf(TEXT.size) * 1.02;
        const columns = Math.floor(TEXT.width / pen.widthOf(1, TEXT.size));
        const heights = NOTES.map((note) => (flow(`“${note}”`, columns).at(-1)!.line + 1) * line + 13);
        const red = p(t.cut, 300) * (1 - p(t.like, 340));
        const green = p(t.keep, 300);
        let bottom = heights.reduce((sum, height) => sum + height, 0) / 2;
        for (let i = NOTES.length - 1; i >= 0; i--) {
          const came = isBack ? 1 : move(comes[i]! - 380, 420, "out");
          bottom -= heights[i]! * came;
          const shown = isBack ? 1 : p(comes[i]! - 380, 300);
          zack(pen.part(0, 0, { alpha: seen * shown }), NOTES[i]!, {
            x: TEXT.x,
            width: TEXT.width,
            size: TEXT.size,
            y: bottom + 30 * (1 - came),
            lineHeight: line,
            rest: lerp(1, 0.3, p(t.like, 340)),
            marks: [
              { phrase: "No text", color: INK.bad, p: red },
              { phrase: "Remove the face", color: INK.bad, p: red },
              { phrase: "Do more of", color: INK.good, p: green },
              { phrase: "keep the end", color: INK.good, p: green },
            ].filter(({ phrase }) => NOTES[i]!.includes(phrase)),
          });
        }
      }

      const last = during(s, end.like + 700, t.hooray - 600, 340);
      if (last > 0) {
        const text = zack(pen.part(0, 14 * (1 - move(end.like + 700, 400, "out")), { alpha: last }), LAST, { ...TEXT, size: 16, y: -60 });
        pen.text("15 minutes later", TEXT.x, -60 + text.height + 26, { size: 16, color: INK.good, alpha: last * p(t.later, 340) });
      }
      const still = { x: -230, y: -129.4, width: 460, height: 258.8 };
      if (atMs >= t.hooray) pen.picture(s.media(frameOf(DANCERS + 40)), still, { alpha: p(t.hooray, 120) * (1 - p(t.hooray + 1900, 1300)) });

      // From here on the film has the whole window.
      const starts = t.look + 450;
      const froze = starts + (FROZEN / FPS) * 1000;
      const grabs = froze + 2000;
      const drops = grabs + 1100;
      const again = drops + 150 + (BACK / FPS) * 1000;
      const playsFrom = (from: number, at: number): number => from + Math.max(0, Math.floor(((atMs - at) / 1000) * FPS));
      let at = Math.min(FROZEN, playsFrom(0, starts));
      if (atMs >= grabs) at = Math.round(lerp(FROZEN, FROZEN - BACK, p(grabs, drops - grabs)));
      if (atMs >= drops + 150) at = Math.min(FROZEN, playsFrom(FROZEN - BACK, drops + 150));
      if (atMs >= t.on) at = playsFrom(FROZEN, t.on);
      if (at > CUT && atMs >= t.on) at += DANCERS - CUT - 1;
      const isPlaying = (atMs >= t.look && atMs < froze) || (atMs >= drops && atMs < again) || atMs >= t.on;

      const sign = during(s, t.look - 900, t.look + 60, 200);
      pen.circle(0, 0, 34, { color: PAGE, border: INK.text, alpha: sign });
      playSign(pen, 3, 0, 24, false, { alpha: sign });
      const isOn = atMs >= t.look && atMs < t.these - 450 && at < DANCERS + ENDING;
      if (!isOn) {
        if (atMs < t.look) point(s, [{ at: t.look, x: pen.cx, y: pen.cy, press: true }]);
        return;
      }
      const grows = move(t.look, 1000);
      const width = isNarrow ? room.width : Math.max(room.width, (room.height * 16) / 9);
      const height = (width * 9) / 16;
      const middle = { x: lerp(pen.cx, room.width / 2, grows), y: lerp(pen.cy, room.height * (isNarrow ? 0.4 : 0.5), grows) };
      const screen = new Pen(pen.shapes, middle.x, middle.y, Math.max(0.06, grows));
      if (isNarrow) new Pen(pen.shapes, 0, 0, 1).box({ x: 0, y: 0, ...room }, { color: PAGE, alpha: grows });
      screen.picture(s.media(frameOf(at)), { x: -width / 2, y: -height / 2, width, height }, { alpha: p(t.look, 120) });
      // The words have to be readable on any picture.
      const under = new Pen(pen.shapes, 0, room.height, 1, grows);
      for (let i = 1; i <= 32; i++) under.box({ x: 0, y: -i * 8, width: room.width, height: i * 8 }, { color: 0x000000, alpha: 0.085 });

      const k = isNarrow ? 0.9 : 1.15;
      const bar = new Pen(pen.shapes, room.width / 2, room.height - 106, k, p(t.look + 900, 340) * (1 - p(t.on + 700, 500)));
      const places = player(bar, { y: 0, width: Math.min(520, (room.width - 40) / k), ratio: at / (DANCERS + ENDING), isPlaying });
      const place = ([x, y]: readonly [number, number]) => {
        const [px, py] = bar.point(x, y);
        return { x: px, y: py };
      };
      const button = place(places.button);
      const knob = (frame: number) => place(places.at(frame / (DANCERS + ENDING)));
      point(s, [
        { at: t.look, x: pen.cx, y: pen.cy, press: true },
        { at: t.look + 2400, ...button, ms: 900 },
        { at: froze, ...button, press: true },
        { at: grabs, ...knob(FROZEN), ms: 500 },
        { at: drops, ...knob(FROZEN - BACK), ms: drops - grabs, drag: true },
        { at: again, ...button, ms: 700, press: true },
        { at: t.on, ...button, press: true },
      ]);
    },
    words: ({ atMs, t }) => ({ isSubtitle: atMs >= t.look && atMs < t.these - 450 }),
  },
);

export const finishItThenShowIt: Record<string, Scene> = {
  "finish-it-then-show-it/1": oneMoreMinute,
  "finish-it-then-show-it/2": theFilm,
};
