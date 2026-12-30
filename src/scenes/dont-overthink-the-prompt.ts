import { clamp, lerp } from "doomed";
import { INK } from "../exhibit-ink";
import { flow, passage } from "./passage";
import { BUTTON, PANEL, type Pen } from "./pen";
import { point, pressAt } from "./pointer";
import { chance, cursor, dashes, player } from "./props";
import { during, type Scene, scene } from "./scene";

/** What Zack said, exactly as it was written down. */
const MESSAGE =
  "Okay, I’m not sure what’s going on, but we want Vane to fully replace GitHub. So just doing refs and all this stuff, we need to get rid of that. The BWF land CLI should work like a git push or whatever. This is to Like I don’t understand how we got to such a weird place. I should be able to turn off GitHub. And everything should work the exact same way as GitHub in Vane. I don’t want to hit forks or all this other crap that you’re talking about. It should just be in parity, in lock step with GitHub. Just check out, clone, all that stuff. Um whatever feature set or requirements or gating or rules or laws or whatever we have around Vane, doesn’t matter. Vane should simply be source control with a specific way to land code. Instead of a pull request. And also be agent first. That’s the outcome. Everything else doesn’t matter.";
const OUTCOME = "turn off GitHub. And work the same way in Vein.";
const ODD = "This is to Like";
const NEEDED = "I should be able to turn off GitHub. And everything should work the exact same way as GitHub";
/** She stops it here, in the middle of a word. */
const HALT = MESSAGE.indexOf("how we got") + 1;

/** When each letter is said, as parts of the time until she stops it. People breathe at commas and at the end of a sentence. */
const LETTERS = ((): number[] => {
  const at: number[] = [];
  let sum = 0;
  for (let i = 0; i < MESSAGE.length; i++) {
    const before = MESSAGE.slice(Math.max(0, i - 2), i);
    sum += 0.5 + chance(i, 3) + (/ $/.test(before) ? 0.6 + 2.4 * chance(i, 5) : 0) + (/, $/.test(before) ? 4 : /\. $/.test(before) ? 9 : 0);
    at.push(sum);
  }
  return at.map((time) => time / at[HALT - 1]!);
})();
const WHOLE = LETTERS.at(-1)!;
const lettersAt = (time: number) => LETTERS.findLastIndex((at) => at <= time) + 1;

const WIDTH = 470;
const SMALL = { size: 10, x: -WIDTH / 2, width: WIDTH };
const heightOf = (pen: Pen) => {
  const { advance, line } = pen.size(SMALL.size);
  const lines = flow(MESSAGE, Math.floor((WIDTH * pen.k) / advance)).at(-1)!.line + 1;
  // On a phone the lines are closer, so that all of them fit.
  const lineHeight = Math.min((line * 0.95) / pen.k, 330 / lines);
  return { lineHeight, height: lines * lineHeight };
};

/** All of it, small. */
function wholeMessage(pen: Pen, look: { rest?: number; alpha?: number; shown?: number; marks?: Parameters<typeof passage>[2]["marks"] } = {}) {
  const { lineHeight, height } = heightOf(pen);
  return passage(pen, MESSAGE, { ...SMALL, y: -height / 2 - 18, lineHeight, ...look });
}

const theMessage = scene(
  { outcome: "outcome", play: "play", stop: "Stop", back: "back", no: "No", says: "says", stops: "stops", middle: "middle" },
  {
    draw: (s) => {
      const { pen, t, atMs, p, move } = s;
      const started = t.play + 90;
      const halted = t.stop;
      const [grab, letGo] = [t.back, t.back + 700];
      const again = letGo + 420;
      const heard = halted - started;
      const rewound = 1 - (t.no - again) / heard;
      const runs = t.stops;
      const FAST = 1600;
      // Where the recording is: 1 is where she stops it.
      const time =
        atMs < halted ? clamp((atMs - started) / heard, 0, 1)
        : atMs < again ? lerp(1, rewound, s.p(grab, 700))
        : atMs < runs ? clamp(rewound + (atMs - again) / heard, 0, 1)
        : lerp(1, WHOLE, s.p(runs, FAST, "linear"));
      const isPlaying = (atMs >= started && atMs < halted) || (atMs >= again && atMs < t.no) || (atMs >= runs && atMs < runs + FAST);

      const small = move(t.outcome, 600);
      const gone = p(runs - 200, 300);
      const y = lerp(0, -178, small);
      pen.part(0, y, { alpha: 1 - gone, textScale: lerp(1, 0.6, small) }).text(OUTCOME, 0, 0, { size: 14.6, color: INK.good, align: "center" });

      const presses = [t.play, t.stop, again, t.no, runs];
      const nearest = presses.reduce((best, at) => (Math.abs(at - atMs) < Math.abs(best - atMs) ? at : best));
      const bar = player(pen, { y: 176, width: 440, open: move(t.outcome, 600), ratio: time / WHOLE, isPlaying, press: pressAt(atMs, nearest) });

      const shown = lettersAt(time);
      const fast = p(runs, 320);
      if (atMs >= started && fast < 1) {
        // The newest line is always at the same height, and the others move up.
        const columns = Math.max(8, Math.floor((WIDTH * pen.k) / pen.size(12).advance));
        const lines = flow(MESSAGE, columns);
        const lineHeight = (pen.size(12).glyph * 1.75) / pen.k;
        let row = 0;
        for (const word of lines) if (word.column === 0 && word.line > 0 && LETTERS[word.index]! <= time) row = word.line - 1 + clamp(((time - LETTERS[word.index]!) * heard) / 190, 0, 1);
        const red = Math.max(during(s, t.stop + 200, 1e9) * Number(atMs < again), p(t.no, 340));
        const view = pen.part(0, 0, { alpha: 1 - fast, scale: 1 - 0.14 * fast });
        const top = 118 - (row + 1) * lineHeight;
        const from = Math.max(0, row - Math.floor(268 / lineHeight) + 1);
        const above = lines.find((word) => word.line >= Math.floor(from));
        const cut = above?.index ?? 0;
        passage(view, MESSAGE.slice(cut), {
          x: -WIDTH / 2, y: top + (above?.line ?? 0) * lineHeight, width: WIDTH, size: 12, lineHeight, shown: shown - cut,
          marks: [{ phrase: ODD, color: INK.bad, p: red }],
        });
      }
      if (fast > 0) wholeMessage(pen, { alpha: fast, shown });

      const px = (at: readonly [number, number]) => { const [x, py] = pen.point(at[0], at[1]); return { x: x + 1, y: py + 3 }; };
      const button = px(bar.button);
      point(s, [{ at: t.play, press: true, ...button }], undefined, 700);
      point(s, [
        { at: t.stop, press: true, ...button },
        { at: grab, ms: 480, ...px(bar.at(1 / WHOLE)) },
        { at: letGo, ms: 700, drag: true, ...px(bar.at(rewound / WHOLE)) },
        { at: again, ms: 260, press: true, ...button },
        { at: t.no, ms: 100, press: true, ...button },
      ], undefined, 900);
      point(s, [{ at: runs, press: true, ...button }], undefined, 700);
    },
  },
);

const BOX = { x: -WIDTH / 2 - 8, width: WIDTH + 16 };
const BUILT = [0, 1, 2];

const thePart = scene(
  { this: "this", practice: "practice", none: "none", had: "had to be there", stay: "stay", send: "send", rewrite: "rewrite", requirements: "requirements", build: "build", why: "why" },
  {
    draw: (s) => {
      const { pen, t, p, move, atMs } = s;
      const { height } = heightOf(pen);
      const top = -height / 2 - 28;
      const boxed = p(t.stay + 250, 400);
      const sentAt = t.send + 60;
      const box = { ...BOX, y: top, height: height + 52 };
      const over = p(s.durationMs - 900, 800);
      const all = pen.part(0, 0, { alpha: 1 - over });
      all.box(box, { color: 0x0a0b0d, border: INK.idle, borderWidth: 1, radius: 8, alpha: boxed });

      const away = move(sentAt, 520, "in");
      if (p(sentAt, 520) < 1) {
        const rest = p(t.had, 340) === 0 ? 1 : lerp(lerp(1, 0.3, p(t.had, 340)), 0.55, p(t.stay, 1000));
        const squeeze = 1 - 0.03 * Math.sin(clamp((atMs - sentAt) / 160, 0, 1) * Math.PI);
        wholeMessage(all.part(0, -420 * away, { scale: squeeze, alpha: s.isStill ? 1 - p(sentAt, 300) : 1 }), { rest, marks: [{ phrase: NEEDED, color: INK.good, p: p(t.had, 500) }] });
      }

      const compared = during(s, t.practice, t.had - 620);
      const isTight = height > 250;
      const note = all.part(0, isTight ? 128 : height / 2 + 34, { alpha: compared });
      if (isTight) note.box({ x: -200, y: -22, width: 400, height: 72 }, { color: PANEL, border: INK.idle, borderWidth: 1, radius: 6 });
      const facts = [["people who know Zack", "years", t.practice], ["the AI", "0 minutes", t.none]] as const;
      for (const [i, [who, long, at]] of facts.entries()) {
        const row = note.part(0, i * 28, { alpha: p(at, 340) });
        row.text(who, -178, 0, { size: 14, color: INK.comment });
        row.text(long, 178, 0, { size: 14, align: "end", color: i ? INK.bad : INK.text });
      }

      const send = { x: BOX.x + BOX.width - 40, y: box.y + box.height - 20 };
      const button = all.part(send.x, send.y, { scale: pressAt(atMs, t.send), alpha: boxed });
      button.box({ x: -30, y: -12, width: 60, height: 24 }, { color: BUTTON, radius: 6 });
      button.text("Send", 0, 0, { size: 11, align: "center" });
      const [x, y] = pen.point(send.x + 8, send.y + 3);
      point(s, [{ at: t.send, press: true, x, y }]);

      // What looks thorough: three lines, all as long as the others, typed without a pause.
      const line = 34;
      const start = top + 34;
      const typed = (atMs - t.requirements) / 620;
      const at = clamp(Math.floor(typed), 0, 2);
      if (atMs > sentAt + 520) {
        const isDone = typed >= 3;
        if (!isDone) cursor(all, typed < 0 ? BOX.x + 16 : BOX.x + 42 + 300 * clamp(typed - at, 0, 1), start + at * line, 15, typed < 0 ? atMs - sentAt - 520 : 0);
      }
      for (const i of BUILT) {
        const done = clamp(typed - i, 0, 1);
        if (done <= 0) continue;
        all.text(`${i + 1}.`, BOX.x + 16, start + i * line, { size: 13, color: INK.text });
        dashes(all, BOX.x + 42, start + i * line, 296, 11 + i, done, { color: INK.text, alpha: 0.75 });
        const builtAt = t.build + i * 250;
        const drop = move(builtAt, 260, "out");
        const settle = 1.5 * Math.sin(clamp((atMs - builtAt - 180) / 160, 0, 1) * Math.PI);
        all.text("built", BOX.x + BOX.width - 20, start + i * line - 9 * (1 - drop) + settle, { size: 13, align: "end", color: INK.good, alpha: p(builtAt, 160) });
      }
    },
  },
);

export const dontOverthinkThePrompt: Record<string, Scene> = {
  "dont-overthink-the-prompt/1": theMessage,
  "dont-overthink-the-prompt/2": thePart,
};

