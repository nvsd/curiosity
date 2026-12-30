import { clamp, lerp } from "doomed";
import { INK } from "../exhibit-ink";
import { LONG_FILE, SHORT_FILE, VOICE_FILE } from "./agents-files";
import { passage } from "./passage";
import { BUTTON, CARD, EDGE, PANEL, type Pen } from "./pen";
import { point } from "./pointer";
import { dashes } from "./props";
import { type Scene, scene, type Shot } from "./scene";

/** A file in a panel. Its lines are cut off at the right side, as in an editor. */
const FILE = { x: -226, y: -146, width: 436, height: 336 };
const SMALL = 8;
const PAD = 10;

interface Line {
  text: string;
  /** From the top of the panel, in units. */
  y: number;
  color: number;
  alpha: number;
}

/** How many characters fit on a line of the panel. */
const columnsOf = (pen: Pen, width = FILE.width): number => Math.floor((width - PAD * 2) / pen.widthOf(1, SMALL));

function header(pen: Pen, name: string, words: string, color: number): void {
  pen.text(name, FILE.x, FILE.y - 16, { size: 12 });
  pen.text(words, FILE.x + FILE.width, FILE.y - 16, { size: 12, align: "end", color });
}

function sheet(pen: Pen, lines: readonly Line[], height = FILE.height): void {
  const columns = columnsOf(pen);
  const line = pen.lineOf(SMALL);
  pen.box({ x: FILE.x, y: FILE.y, width: FILE.width, height }, { color: PANEL, border: EDGE, borderWidth: 1, radius: 4 });
  for (const { text, y, color, alpha } of lines) {
    // Lines fade at the edges of the panel, so that none of them is cut in half.
    const seen = clamp((y - line * 0.3) / (line * 0.7), 0, 1) * clamp((height - y - line * 0.3) / (line * 0.7), 0, 1);
    if (seen > 0) pen.text(text.slice(0, columns), FILE.x + PAD, FILE.y + y, { size: SMALL, color, alpha: seen * alpha });
  }
}

/** The long file. `grown` is how much of the new lines is there, and `at` how many lines it is scrolled. */
function longFile(pen: Pen, { grown, fresh, at, isFast = 0 }: { grown: number; fresh: number; at: number; isFast?: number }): void {
  const pitch = pen.lineOf(SMALL);
  const lines: Line[] = [];
  let y = PAD + pitch / 2 - at * pitch;
  for (const line of LONG_FILE) {
    const isNew = line.startsWith("+");
    const room = isNew ? grown : 1;
    if (y > -pitch && y < FILE.height + pitch && room > 0.05) {
      lines.push({ text: line.slice(1), y, color: isNew && fresh > 0.5 ? INK.bad : INK.text, alpha: (isNew ? clamp(grown * 2 - 1, 0, 1) : 1) * lerp(0.85, 0.5, isFast) });
    }
    y += pitch * room;
  }
  sheet(pen, lines);
}

/** The most that the long file can be scrolled. */
const endOf = (pen: Pen): number => LONG_FILE.length + 1 - Math.floor((FILE.height - PAD) / pen.lineOf(SMALL));

/** She presses the speed until it says 2, and at the end until it says 1 again. */
const FASTER = [1.25, 1.5, 2];
function speeds(t: Record<"while" | "there", number>): { at: number; speed: number }[] {
  return [...FASTER.map((speed, i) => ({ at: t.while + 1750 + i * 430, speed })), { at: t.there - 380, speed: 0.75 }, { at: t.there + 60, speed: 1 }];
}

const theLongFile = scene(
  { agents: "AGENTS.md", four: "four days", loads: "all of it", while: "while", about: "A chat about", third: "whether to have", all: "all of it", there: "There", advice: "Zack's advice", file: "Zack's file" },
  {
    draw: (s) => {
      const { pen, t, end, p, move, controls } = s;
      const comes = move(t.agents - 420, 450, "out");
      const file = pen.part(0, 40 * (1 - comes), { alpha: p(t.agents - 420, 340) });
      const grown = move(t.four, 1500);
      const slowly = clamp((s.atMs - t.loads) / (t.while - t.loads), 0, 1);
      const crawl = 13 * slowly;
      const last = endOf(pen);
      const flies = clamp((s.atMs - t.about + 60) / (t.all + 60 - t.about), 0, 1);
      const isFast = p(t.about - 60, 300) * (1 - p(t.all, 60));
      longFile(file, { grown, fresh: grown > 0 ? 1 - p(t.four + 1900, 200) : 0, at: Math.round(crawl) * (1 - flies) + last * flies, isFast });
      const words = Math.round(lerp(942, 1783, p(t.four, 1500)));
      const lit = p(t.file, 340);
      header(file, "AGENTS.md", `${words.toLocaleString("en-US")} words`, grown > 0 ? INK.bad : INK.comment);
      const wide = pen.widthOf(11, 12) + 12;
      file.box({ x: FILE.x + FILE.width - wide + 6, y: FILE.y - 26, width: wide, height: 20 }, { color: INK.bad, alpha: 0.28 * lit, radius: 3 });

      const bar = p(t.loads - 300, 340);
      const reads = lerp(crawl / last, 1, flies);
      file.box({ x: FILE.x + FILE.width + 8, y: FILE.y, width: 4, height: FILE.height }, { color: BUTTON, alpha: bar, radius: 2 });
      file.box({ x: FILE.x + FILE.width + 8, y: FILE.y, width: 4, height: Math.max(5, FILE.height * reads) }, { color: flies >= 1 ? INK.text : INK.comment, alpha: bar, radius: 2 });

      const says = p(t.advice, 340);
      pen.part(0, -12 * (1 - move(t.advice, 420, "out")), { alpha: says }).text("Zack's advice: keep it short", FILE.x, FILE.y - 42, { size: 14 });

      const [x, y] = pen.point(120, 30);
      const { speed } = controls;
      point(s, [{ at: t.loads, x, y }, ...speeds(t).map(({ at }) => ({ at, x: speed.x, y: speed.y, press: true, ms: at < t.about ? 700 : 300 }))], undefined, end.there - t.there);
    },
    controls: ({ t, p, atMs }) => {
      const pressed = speeds(t).findLast(({ at }) => atMs >= at);
      const isNear = atMs >= t.while + 1500 && atMs < t.there + 700;
      return { alpha: p(t.while + 600, 400) * (1 - p(t.there + 900, 400)), speed: pressed?.speed ?? 1, ...(isNear && { lit: "speed" as const }) };
    },
  },
);

const POINTS_AT = SHORT_FILE.findIndex((line) => line.includes("voice.md"));

/** The short file, with the line that points to the other one, and that file when it is open. */
function shortFile(pen: Pen, { marked, rest, open }: { marked: number; rest: number; open: number }): { x: number; y: number } {
  const pitch = pen.lineOf(SMALL) * 1.25;
  const columns = columnsOf(pen);
  pen.box({ x: FILE.x, y: FILE.y, width: FILE.width, height: FILE.height }, { color: PANEL, border: EDGE, borderWidth: 1, radius: 4 });
  let y = FILE.y + PAD;
  let gap = 0;
  let link = { x: 0, y: 0 };
  for (const [i, text] of SHORT_FILE.entries()) {
    if (i !== POINTS_AT) {
      // On a phone, the open file pushes the last lines out of the panel.
      const seen = clamp((FILE.y + FILE.height - y - pitch) / pitch, 0, 1);
      if (text && seen > 0) pen.text(text.slice(0, columns), FILE.x + PAD, y + pitch / 2, { size: SMALL, alpha: rest * seen });
      y += pitch;
      continue;
    }
    // This line is always there in full, because it's the one that matters.
    const line = passage(pen, text, { x: FILE.x + PAD, y, width: FILE.width - PAD * 2, size: SMALL, lineHeight: pitch, marks: [{ phrase: text, color: INK.good, p: marked }] });
    link = { x: FILE.x + 150, y: y + pitch / 2 };
    y += line.height;
    gap = Math.min(196, FILE.y + FILE.height - y - 6) * open;
    if (open > 0.02) {
      const height = gap - 12;
      pen.box({ x: FILE.x + PAD, y: y + 5, width: FILE.width - PAD * 2, height }, { color: CARD, border: INK.good, borderWidth: 1, radius: 3 });
      for (const [row, voice] of VOICE_FILE.filter(Boolean).entries()) {
        const at = 11 + row * pen.lineOf(SMALL);
        const seen = clamp((height - at - 6) / 8, 0, 1);
        if (seen > 0) pen.text(voice.slice(0, columns - 4), FILE.x + PAD * 2, y + 5 + at, { size: SMALL, alpha: seen, color: voice.startsWith("#") ? INK.text : INK.comment });
      }
    }
    y += gap;
  }
  return link;
}

const theShortFile = scene(
  { zack: "zack.md", not: "not in it", line: "this line", where: "where", open: "open", closed: "closed", called: "This is called", progressive: "progressive", short: "short", layoffs: "layoffs" },
  {
    draw: (s) => {
      const { pen, t, end, atMs, p, move, isStill } = s;
      const slides = move(t.zack - 750, 750);
      if (slides < 1) {
        const long = pen.part(-240 * slides, 0, { alpha: 1 - p(t.zack - 720, 330) });
        longFile(long, { grown: 1, fresh: 0, at: endOf(pen) });
        header(long, "AGENTS.md", "1,783 words", INK.bad);
      }
      const away = p(t.called - 250, 340);
      const back = p(t.short - 100, 340);
      const seen = p(t.zack - 750, 350) * Math.max(1 - away, back);
      const file = pen.part(isStill ? 0 : 560 * (1 - slides), 0, { alpha: seen });
      const open = move(t.open, 500) * (1 - move(t.closed, 380));
      const marked = p(t.where, 340);
      let link = { x: 0, y: 0 };
      if (seen > 0) {
        header(file, "AGENTS.md", "147 words", INK.good);
        link = shortFile(file, { marked, rest: lerp(1, 0.3, marked), open });
      }
      pen.text("progressive disclosure", 0, 0, { size: 28, align: "center", alpha: p(t.progressive, 340) * (1 - p(t.short - 420, 300)) });

      if (atMs < t.called) {
        const [x, y] = file.point(link.x, link.y);
        point(s, [{ at: t.open, x, y, press: true }, { at: t.closed, x, y, press: true }]);
      }
      quickChat(s, t.layoffs, end.layoffs);
    },
  },
);

/** A meeting that nobody wants to be invited to. It opens, has a second page, and closes at once. */
function quickChat({ pen, p, move }: Shot, at: number, said: number): void {
  const leaves = said + 700;
  const alpha = p(at - 260, 200) * (1 - p(leaves, 380));
  if (alpha <= 0) return;
  const [width, height] = [250, 150];
  const card = pen.part(0, -60 * (1 - move(at - 260, 260, "in")) + 40 * move(leaves, 400, "in"), { alpha });
  const opens = move(at + 420, 420) * (1 - move(at + 1130, 260, "in"));
  card.box({ x: -width / 2, y: -height / 2, width, height }, { color: 0xe9e8e2, radius: 6, shadow: "lg" });
  for (let row = 0; row < 7; row++) dashes(card, -width / 2 + 20, -48 + row * 16, row === 6 ? 90 : 205, row + 60, 1, { color: 0x6b6e76, height: 4 });
  // The front page turns around its left side, so it gets narrow.
  const turned = Math.cos(opens * 1.36);
  const wide = width * turned;
  card.box({ x: -width / 2, y: -height / 2, width: wide, height }, { color: CARD, border: EDGE, radius: 6 });
  card.box({ x: -width / 2, y: -height / 2, width: Math.min(5, wide), height }, { color: INK.number, radius: 2 });
  if (turned < 0.97) return;
  card.text("Quick chat", -width / 2 + 24, -36, { size: 20 });
  card.text("Friday 4:45 PM", -width / 2 + 24, -6, { size: 14, color: INK.comment });
  card.text("Page 1 of 2", -width / 2 + 24, 46, { size: 11, color: INK.comment });
}

export const keepAgentsMdSlim: Record<string, Scene> = {
  "keep-agents-md-slim/1": theLongFile,
  "keep-agents-md-slim/2": theShortFile,
};
