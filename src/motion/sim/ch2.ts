import { curve, gate, item, outcome } from "../kit/figure";
import { C, type Pen } from "../kit/pen";
import { appWindow, lines } from "../kit/screen";
import { type Clock, mix } from "../kit/time";

const KEPT = [3, 10, 16];
const IDEAS = [["Scene grammar", "grammar", 55.1], ["Shared clock", "clock", 56.4], ["Word-synced cues", "cues", 58.3]] as const;

/** Ch 2.1: the same approach stops at the same place. Twenty at once find the three that get there. */
export function wideFanout(p: Pen, k: Clock): void {
  const back = k.say("step", 26.9);
  const fan = k.say("fan", 30.0);
  const second = k.say("graphics", 40.6);
  const dim = k.say("ruled", 44.4);
  const converge = k.say("converge", 51.7);

  outcome(p, 330, 0, k.go(k.say("smoothly", 59.1), 0.7), "Smooth lessons", { side: "right", a: k.go(k.time(0.4)) });
  p.group({ a: 1 - k.go(back, 0.9) }, () => {
    const starts = [k.time(1), k.say("dead", 4.2), k.say("raw", 11.2), k.say("static", 12.9), k.say("attempt", 15.0), k.say("over", 19.3)];
    starts.forEach((at, i) => {
      const y = -110 + i * 44;
      p.line([-330, y, 88, y], C.ink, 2.5, i === starts.length - 1 ? 1 : mix(1, 0.4, k.go(at + 1.6, 0.6)), k.go(at, 1.3));
      p.text(-350, y, `Attempt ${i + 1}`, { size: 15, color: C.soft, align: "end", a: k.go(at, 0.4) });
    });
    gate(p, 100, 0, 140, "Coordinate drift", C.bad, k.go(k.say("drift", 16.9) - 1.2, 0.8));
  });

  p.dot(-420, 0, 5, C.ink, k.go(fan - 0.6));
  for (let i = 0; i < 20; i++) {
    const at = i < 10 ? fan + i * 0.12 : second - 1 + (i - 10) * 0.12;
    const keeps = KEPT.includes(i);
    const y = -180 + (i / 19) * 360;
    p.line(curve(-420, 0, 40, y), keeps ? C.ink : C.soft, 2, keeps ? 1 : mix(0.7, 0.14, k.go(dim, 1.2)), k.go(at, 1.4));
  }
  const kinds = 1 - k.go(dim, 0.8);
  p.text(64, -96, "Industry practice", { size: 18, align: "start", a: k.go(fan + 2, 0.6) * kinds });
  p.text(64, 96, "Research papers", { size: 18, align: "start", a: k.go(second + 1, 0.6) * kinds });
  KEPT.forEach((n, i) => {
    const y = -180 + (n / 19) * 360;
    p.dot(40, y, 5, C.ink, k.go(k.say("three", 50.2), 0.5));
    const [name, word, near] = IDEAS[i]!;
    p.text(58, y, name, { size: 18, align: "start", a: k.go(k.say(word, near) - 0.4, 0.5) });
    p.line(curve(212, y, 314, 0), C.ink, 2.5, 1, k.go(Math.max(converge, k.say(word, near) - 0.2), 1.1));
  });
  p.text(360, 28, "120 fps", { size: 17, color: C.soft, align: "start", a: k.go(k.say("120", 59.9) - 0.2, 0.5) });
}

const PARTS = [
  ["Research", "drafts", 15.0, "", 0], ["Engine", "get", 15.3, "", 0], ["Voice", "bloated", 15.6, "", 0],
  ["Two extra servers", "servers", 18.6, "servers", 49.2], ["Image generation", "image", 20.3, "image", 50.6], ["Auth proxy", "auth", 23.0, "pipeline", 51.4],
  ["SVG retry loops", "SVG", 24.6, "retry", 52.0], ["Cache bus", "cache", 27.0, "loops", 52.4],
] as const;

/** Ch 2.2: two questions for every part of a plan, and what is left builds in four seconds. */
export function planPruning(p: Pen, k: Clock): void {
  const pull = k.say("pull", 7.8);
  const draft = k.say("bloated", 15.6);
  const questions = 1 - k.go(pull - 0.4, 0.8);
  p.group({ a: questions }, () => {
    p.text(-210, -70, "Before any code", { size: 16, color: C.soft, align: "start", a: k.go(k.time(0.3)) });
    ["What else could do this job?", "What do we lose without it?"].forEach((text, i) => {
      const a = k.go(k.say(i ? "twice" : "pressure", i ? 5.5 : 4.0) - 0.4, 0.6);
      p.text(-210, -20 + i * 54, String(i + 1), { size: 20, color: C.soft, align: "start", a });
      p.text(-176, -20 + i * 54, text, { size: 24, align: "start", a });
    });
  });
  for (let i = 0; i < 3; i++) {
    const a = k.go(pull + i * 0.45, 0.7) * (1 - k.go(draft - 0.9, 0.7));
    appWindow(p, -290 + i * 290, 0, 250, 270, `reference ${i + 1}`, () => {
      for (let n = 0; n < 9; n++) lines(p, -104 + ((n + i) % 3) * 18, -92 + n * 23, [90 + ((n * 37 + i * 23) % 80)], n % 4 === i ? C.soft : C.line);
    }, { a });
  }

  const table = k.go(draft - 0.2, 0.7);
  const other = k.say("alternatives", 37.8);
  const without = k.say("dropping", 43.4);
  p.text(-440, -182, "Part", { size: 15, color: C.soft, align: "start", a: table });
  p.text(-200, -182, "Alternative", { size: 15, color: C.soft, align: "start", a: k.go(other - 0.4) });
  p.text(-40, -182, "Without it", { size: 15, color: C.soft, align: "start", a: k.go(without - 0.4) });
  PARTS.forEach(([name, word, near, drop, late], i) => {
    const a = k.go(k.say(word, near), 0.5);
    const gone = drop ? k.go(k.say(drop, late), 0.7) : 0;
    const y = -144 + i * 42;
    p.box(-190, y + 21, 500, 1, { fill: C.line, a: a * 0.7 });
    item(p, -440, y, name, { a, gone, size: 18 });
    p.text(-200, y, drop ? "Yes" : "None better", { size: 16, color: C.soft, align: "start", a: k.go(other + i * 0.14) * (1 - gone * 0.7) });
    p.text(-40, y, drop ? "Nothing lost" : "Breaks", { size: 16, color: drop ? C.ink : C.soft, align: "start", a: k.go(without + i * 0.14) * (1 - gone * 0.7) });
  });
  const seconds = Math.round(k.keys([draft, 4], [k.say("seconds", 31.5), 48], [k.say("forty-eight", 55.7) - 1.2, 48], [k.say("four", 57.4), 4]));
  p.number(290, -40, String(seconds), 110, C.ink, 7, table);
  p.text(290, 46, "seconds to build", { size: 18, color: C.soft, a: table });
  outcome(p, 250, 116, k.go(k.say("ships", 61.3) - 0.3, 0.5), "It ships", { side: "right", a: k.go(k.say("clean", 58.7), 0.6) });
}
