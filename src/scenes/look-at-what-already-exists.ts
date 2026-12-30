import { clamp, lerp } from "doomed";
import { INK } from "../exhibit-ink";
import { passage, zack } from "./passage";
import { BUTTON, EDGE, PAGE, PANEL, type Pen } from "./pen";
import { point } from "./pointer";
import { chance, check, cursor, dashes } from "./props";
import { during, type Scene, scene, type Shot } from "./scene";

const NOTCH = "Use Mobbin to find a better user experience for the Notch app. [...] I want there to be like a single feed for communication that comes in.";
const GAMES = "Use the wide-research skill (20-lens practical + academic parallel research swarm) to do research on the best way to have AI evaluate games and what not like this.";
const FEED = { width: 280, height: 345, rows: 8 };

/** The top of a Mac screen, as one line, with the notch in the middle. */
function macEdge(pen: Pen, y: number, drawn: number, notch: { width: number; height: number; alpha: number }): void {
  const side = 226;
  pen.trace([-side, y + 70, -side, y + 12, -side + 4, y + 4, -side + 12, y, side - 12, y, side - 4, y + 4, side, y + 12, side, y + 70], drawn, { color: INK.comment, width: 1.5 });
  const { width, height, alpha } = notch;
  if (alpha > 0) {
    pen.box({ x: -width / 2, y: y - 0.6, width, height }, { color: 0x000000, border: INK.comment, radius: 7, alpha });
    pen.box({ x: -width / 2 + 1, y: y - 2, width: width - 2, height: 9 }, { color: 0x000000, alpha });
  }
}

/** A message app that nobody makes. Each has its own order of things. */
function phone(pen: Pen, seed: number): void {
  pen.box({ x: -42, y: -84, width: 84, height: 168 }, { color: PANEL, border: EDGE, radius: 11, borderWidth: 1.2 });
  pen.box({ x: -12, y: -79, width: 24, height: 5 }, { color: 0x000000, radius: 2.5 });
  dashes(pen, -33, -62, 34, seed, 1, { color: INK.text, height: 5 });
  const rows = seed % 2 ? 5 : 6;
  const step = 128 / rows;
  for (let i = 0; i < rows; i++) {
    const y = -42 + i * step;
    const tone = [INK.string, INK.number, INK.good, INK.note, INK.bad][Math.floor(chance(seed, i) * 5)]!;
    if (seed % 3 === 2) pen.box({ x: -34, y: y - 6, width: 68, height: step - 5 }, { color: 0x1b1e23, radius: 4 });
    pen.circle(-27, y + 1, 5, { color: tone, alpha: 0.75 });
    dashes(pen, -17, y - 2, 26 + 16 * chance(seed, i + 9), seed + i, 1, { color: INK.text, alpha: 0.7, height: 3 });
    dashes(pen, -17, y + 5, 44, seed * 7 + i, 1, { height: 2.4 });
  }
}

const realApps = scene(
  { shush: "Shhh", notch: "notch", zack: "Zack asked", look: "look around", mobbin: "Mobbin", proposal: "proposal", four: "four", minutes: "minutes", design: "design", meeting: "meeting" },
  {
    pictures: ["shhh-feed"],
    draw: (s) => {
      const { pen, t, atMs, p, move } = s;
      const first = 1 - move(t.mobbin - 100, 520);
      const lid = move(t.notch, 380, "out");
      if (first > 0) macEdge(pen.part(0, -110 * (1 - first), { alpha: first }), -120, p(t.shush, 800), { width: 104, height: lerp(17, 29, lid), alpha: p(t.notch - 60, 260) });

      const said = during(s, t.zack, t.design - 200, 420);
      if (said > 0) {
        const y = lerp(-46, -190, move(t.mobbin - 100, 520));
        zack(pen.part(0, 14 * (1 - move(t.zack, 450, "out")), { alpha: said }), NOTCH, { x: -215, y, width: 430, size: 12, marks: [{ phrase: "Use Mobbin", color: INK.good, p: p(t.look, 340) }] });
      }

      // The row glides at one speed, and coasts to a stop.
      const from = t.mobbin + 200;
      const row = during(s, from, t.design - 200, 420);
      if (row > 0) {
        const brake = t.four - 500;
        const gone = (Math.min(atMs, brake) - from + (atMs > brake ? 900 * (1 - (1 - clamp((atMs - brake) / 1800, 0, 1)) ** 2) : 0)) / 1000;
        for (let i = 0; i < 9; i++) {
          const x = -190 + i * 104 - gone * 34;
          const edge = clamp((228 - Math.abs(x)) / 46, 0, 1);
          if (edge > 0) phone(pen.part(x, 34, { alpha: row * edge }), i + 1);
        }
        pen.text("drawn for this lesson", 0, 140, { size: 10, color: INK.comment, align: "center", alpha: row });
        const seconds = Math.round(240 * p(t.minutes + 300 - 2000, 2000, "out"));
        pen.text(`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`, 0, 174, { size: 20, align: "center", alpha: row * p(t.proposal, 340), color: seconds === 240 ? INK.good : INK.text });
      }

      invite(s, t.meeting, "60 min");

      const opens = t.meeting + 2300;
      const feed = move(opens + 300, 700);
      if (atMs >= opens) {
        const width = lerp(104, FEED.width + 14, move(opens + 150, 420));
        // It gets longer by one row at a time.
        const rows = s.isStill ? feed * FEED.rows : Math.min(FEED.rows, Math.max(0, (atMs - opens - 480) / 80));
        const whole = Math.floor(rows) + clamp((rows % 1) * 1.6, 0, 1);
        const height = 24 + (FEED.height - 14) * Math.min(1, whole / FEED.rows);
        const y = -188;
        macEdge(pen.part(0, 0, { alpha: p(opens, 300) }), y, 1, { width, height, alpha: p(opens, 300) });
        if (rows > 0) {
          pen.picture(s.media("shhh-feed"), { x: -FEED.width / 2, y: y + 8, width: FEED.width, height: FEED.height }, { radius: 5 });
          const cut = y + height - 6;
          pen.box({ x: -FEED.width / 2 - 1, y: cut, width: FEED.width + 2, height: y + 10 + FEED.height - cut }, { color: PAGE });
          pen.box({ x: -width / 2 + 1, y: cut - 1, width: width - 2, height: 7 }, { color: 0x000000 });
          pen.line([-width / 2, cut - 1, -width / 2, cut + 3, -width / 2 + 3, cut + 6, width / 2 - 3, cut + 6, width / 2, cut + 3, width / 2, cut - 1], { color: INK.comment, width: 1.5 });
        }
        pen.text("Shhh today", 0, 180, { size: 13, color: INK.comment, align: "center", alpha: p(opens + 1300, 340) });
      }
    },
  },
);

/** A meeting that drops in, sits there, and folds shut. */
export function invite({ pen, p, move }: Pick<Shot, "pen" | "p" | "move">, at: number, detail: string, title = "(no title)", sitsMs = 1250): void {
  const shut = move(at + sitsMs, 420, "in");
  const alpha = p(at - 260, 200) * (1 - p(at + sitsMs + 260, 200));
  if (alpha <= 0) return;
  const drop = move(at - 260, 260, "out");
  const settle = 3 * Math.sin(clamp((move(at, 200) - 0) * Math.PI, 0, Math.PI));
  const height = 112 * (1 - shut) + 2;
  const card = pen.part(0, -50 * (1 - drop) + settle, { alpha });
  card.box({ x: -120, y: -height / 2, width: 240, height }, { color: PANEL, border: EDGE, radius: 6, shadow: "md" });
  card.box({ x: -120, y: -height / 2, width: 5, height }, { color: INK.number, radius: 2 });
  const inside = card.part(0, 0, { alpha: 1 - p(at + sitsMs, 160) });
  inside.text(title, -100, -32, { size: 14, color: title.startsWith("(") ? INK.comment : INK.text });
  inside.text(detail, -100, -6, { size: 14 });
  for (const [i, answer] of ["Accept", "Decline"].entries()) {
    inside.box({ x: -100 + i * 78, y: 18, width: 70, height: 22 }, { color: BUTTON, radius: 5 });
    inside.text(answer, -65 + i * 78, 29, { size: 10.5, align: "center", color: INK.comment });
  }
}

const CARD = { width: 262, height: 112 };

const openTheSource = scene(
  { wanted: "wanted", odd: "And what not", what: "Like what", came: "This one", summary: "summary", confident: "confident", move: "move", paper: "paper", frames: "With more frames", right: "more right", type: "One type", share: "larger share", simple: "too simple", have: "Have the", open: "open" },
  {
    pictures: ["paper-2508-21496"],
    draw: (s) => {
      const { pen, t, atMs, p, move, end, room } = s;
      const said = during(s, t.wanted, t.came, 420);
      if (said > 0) {
        const y = lerp(12, 0, move(t.wanted, 450, "out")) - 40 * move(t.came, 420, "in");
        const quote = zack(pen.part(0, y, { alpha: said }), GAMES, { x: -215, y: -64, width: 430, size: 13, marks: [{ phrase: "and what not like this", color: INK.comment, p: p(t.odd, 700), isLine: true }] });
        const last = quote.find("this.”")[0]!;
        const waits = atMs - end.what;
        if (waits < 2 * 1060) cursor(pen, last.x + last.width + 5, y + last.y + last.height / 2, 17, waits, { alpha: said });
      }

      // The first page of the paper, which is the brightest thing here.
      const rise = move(t.paper - 640, 700, "out");
      const back = p(t.frames, 400) * (1 - p(t.open - 420, 420));
      if (atMs > t.paper - 700) {
        const page = pen.part(0, 470 * (1 - rise) - 10, { scale: 1 - 0.05 * back, alpha: s.isStill ? rise : 1 });
        page.picture(s.media("paper-2508-21496"), { x: -136, y: -176, width: 272, height: 352 }, { alpha: lerp(1, 0.13, back), radius: 2 });
        passage(pen, "arXiv 2508.21496, Lu et al., CC BY-NC-SA 4.0", { x: -230, y: 172, width: 460, size: 9.5, color: INK.comment, align: "center", alpha: p(t.paper + 200, 340) * (1 - back) });
      }
      const facts = pen.part(0, 0, { alpha: back });
      const right = facts.part(-210, -58, { alpha: p(t.right, 340) });
      right.text("right answers", 0, 0, { size: 16 });
      right.text("up", 210, 0, { size: 16, color: INK.good });
      const grown = 26 + 48 * move(t.right, 900);
      right.box({ x: 330, y: 22 - grown, width: 26, height: grown }, { color: INK.good, radius: 2 });
      const wrong = facts.part(-210, 64, { alpha: p(t.type, 340) });
      wrong.text("one type of mistake", 0, 0, { size: 16 });
      wrong.text("larger share", 0, 26, { size: 16, color: INK.bad, alpha: p(t.share, 340) });
      wrong.box({ x: 270, y: -4, width: 146, height: 26 }, { color: INK.bad, alpha: 0.28, radius: 2 });
      wrong.box({ x: 270, y: -4, width: lerp(34, 84, move(t.share, 900)), height: 26 }, { color: INK.bad, radius: 2 });

      // The summary. She holds it by a corner, so it hangs from there.
      const dragged = t.move + 160;
      const letGo = dragged + 800;
      const halfRoom = (room.width - pen.cx) / pen.k;
      const away = move(dragged, 800);
      const falls = t.simple - 80;
      const x = lerp(-CARD.width / 2, halfRoom - CARD.width * 0.34, away);
      const y = lerp(-CARD.height / 2 - 8, -CARD.height / 2 - 26, away) + 620 * move(falls + 180, 620, "in");
      const hung = clamp((atMs - t.move) / 200, 0, 1);
      const swing = Math.exp(-Math.max(0, atMs - letGo) / 260) * Math.sin((atMs - dragged) / 150);
      const turn = s.isStill ? 0 : (hung * (atMs < letGo ? 4 * clamp((atMs - dragged) / 200, 0, 1) + 1.5 * swing : 5 + 3 * swing) * Math.PI) / 180;
      const arrives = move(t.summary - 380, 450, "out");
      const lift = hung * (1 - p(letGo, 200));
      const grip = 14;
      const card = pen.part(x + grip, y + grip, { alpha: p(t.summary - 380, 340), turn, scale: 1 + 0.03 * lift }).part(-grip, -grip + 40 * (1 - arrives));
      if (atMs > t.summary - 400 && y < 500) {
        card.box({ x: 0, y: 0, ...CARD }, { color: 0x1b1e23, border: EDGE, radius: 9, shadow: lift > 0 ? "lg" : "md" });
        passage(card, "more video frames -> more invented", { x: 14, y: 34, width: CARD.width - 28, size: 10.5, align: "center" });
      }
      const size = 1 + 0.15 * move(t.confident, 300);
      const dropped = move(falls, 620, "in");
      const badge = card.part(CARD.width - 20, 20 + 560 * dropped - (dropped > 0 ? 620 * move(falls + 180, 620, "in") : 0), { scale: size, alpha: p(t.summary, 260) });
      if (dropped < 1) {
        badge.circle(0, 0, 11, { color: INK.good });
        check(badge, 0, 0, 11, p(t.summary, 340), { color: 0x000000, width: 2.4 });
      }
      const [px, py] = pen.point(-CARD.width / 2 + grip, -CARD.height / 2 - 8 + grip);
      const [qx, qy] = pen.point(halfRoom - CARD.width * 0.34 + grip, -CARD.height / 2 - 26 + grip);
      point(s, [{ at: t.move, x: px, y: py, press: true }, { at: dragged, ms: 160, drag: true, x: px, y: py }, { at: letGo, ms: 800, drag: true, x: qx, y: qy }], { x: pen.cx - 80, y: room.height + 30 });
    },
  },
);

export const lookAtWhatAlreadyExists: Record<string, Scene> = {
  "look-at-what-already-exists/1": realApps,
  "look-at-what-already-exists/2": openTheSource,
};
