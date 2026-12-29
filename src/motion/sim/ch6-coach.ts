import { check, gate } from "../kit/figure";
import { C, type Pen } from "../kit/pen";
import { appWindow } from "../kit/screen";
import { type Clock, mix } from "../kit/time";

const NOTES = [[0.22, "Punish that"], [0.48, "Block low"], [0.76, "Good spacing"]] as const;

/** A moment in a match, as training mode shows it: two players as boxes, and where a move reaches. */
function replay(p: Pen, w: number, h: number, u: number): void {
  p.box(0, 0, w, h, { r: 6, fill: C.bg, edge: C.line });
  const s = w / 420;
  const reach = Math.max(0, Math.sin(u * Math.PI * 14));
  const near = 58 + 14 * Math.sin(u * 23);
  p.box(0, h * 0.36, w * 0.92, 1.4 * s, { fill: C.line });
  for (const side of [-1, 1]) {
    const life = 1 - u * (side < 0 ? 0.35 : 0.7);
    p.box(side * 100 * s, -h * 0.41, 170 * s, 5 * s, { r: 2, fill: C.raised });
    p.box(side * (185 - 85 * life) * s, -h * 0.41, 170 * life * s, 5 * s, { r: 2, fill: C.soft });
    p.box(side * near * s, h * 0.36 - 48 * s, 40 * s, 94 * s, { r: 3 * s, fill: C.raised, edge: C.soft });
  }
  p.box((-near + 20 + 28 * reach) * s, h * 0.36 - 62 * s, 56 * reach * s, 15 * s, { r: 2 * s, fill: C.bad, edge: C.bad, a: 0.65 });
}

function timeline(p: Pen, x: number, y: number, w: number, u: number, notes: number): void {
  p.box(x, y, w, 5, { r: 2.5, fill: C.line });
  p.box(x - w / 2 + (w * u) / 2, y, w * u, 5, { r: 2.5, fill: C.ink });
  NOTES.forEach(([at], i) => u > at && notes > i && p.dot(x - w / 2 + w * at, y, 6, C.outcome));
}

/** Ch 6.2: one clip at a time waits for one person. A harness runs full matches and brings back proof. */
export function fgCoachLoop(p: Pen, k: Clock): void {
  const center = k.say("centerpiece", 12.4);
  const styling = k.say("styling", 14.0);
  const drop = k.say("Impeccable", 18.6);
  const unlock = k.say("unlock", 27.0);
  const now = k.say("right", 30.3);
  const replace = k.say("replace", 39.5);
  const runs = k.say("full", 43.9);
  const lineup = k.say("lines", 48.0);

  const app = 1 - k.go(unlock - 0.4, 0.8);
  const aside = k.go(drop - 1, 1);
  p.group({ a: app }, () => {
    const u = (k.t / 26) % 1;
    const focus = k.go(k.say("timeline", 8.8) - 0.3, 0.8);
    appWindow(p, 130 * aside, 0, 640, 372, "FG-Coach", () => {
      p.group({ y: -34 }, () => replay(p, 596, 236, u));
      timeline(p, 0, 118, 580, u, 3 * focus);
      p.text(-290, 146, NOTES.findLast(([at]) => u > at)?.[1] ?? "Watching the match", { size: 16, align: "start", a: focus });
    }, { scale: mix(1, 1.03, k.go(center - 1.4, 1) * (1 - k.go(styling, 1))) });
    [["Impeccable", drop], ["Web design guidelines", k.say("web-design-guidelines", 20.1)]].forEach(([name, at], i) => p.text(-450, -20 + i * 40, name as string, { size: 18, align: "start", a: k.go(at as number, 0.6) }));
  });

  const slow = k.go(unlock + 0.3, 0.8) * (1 - k.go(replace, 0.8));
  p.group({ a: slow }, () => {
    const score = k.say("four", 35.4);
    const pass = k.go(k.say("goes", 33.4), 2);
    for (let i = 0; i < 6; i++) {
      const a = k.go(i === 0 ? unlock + 0.4 : k.say("real", 37.8) - 0.4 + i * 0.12, 0.6);
      p.group({ x: i === 0 ? mix(-160, 250, pass) : -100 - i * 62, a: i === 0 ? a : a * mix(1, 0.4, i / 6) }, () => {
        p.box(0, 0, 178, 112, { r: 6, fill: C.panel, edge: C.dim });
        p.group({ y: -6 }, () => replay(p, 162, 86, 0.3 + i * 0.1));
      });
    }
    gate(p, 60, 0, 100, "You", C.soft);
    p.text(250, 84, "8 seconds", { size: 18, color: C.soft, a: k.go(k.say("eight-second", 32.3), 0.6) });
    p.text(250, -84, "4 of 5", { size: 24, bold: true, a: k.go(score, 0.6) });
    p.text(-250, 112, "Real matches waiting", { size: 18, color: C.soft, a: k.go(k.say("wait", 38.5) - 0.5, 0.6) });
  });

  // Whole matches, each with what the coach said and when.
  p.group({ a: k.go(replace + 0.8, 0.9) }, () => {
    p.text(-440, -170, "Full matches", { size: 16, color: C.soft, align: "start" });
    p.text(440, -170, "Verified", { size: 16, color: C.soft, align: "end", a: k.go(lineup, 0.6) });
    for (let i = 0; i < 5; i++) {
      const y = -120 + i * 68;
      const u = k.go(runs - 0.3 + i * 0.3, lineup - runs);
      p.group({ x: -376, y }, () => replay(p, 100, 56, Math.max(0.02, u * 0.9)));
      timeline(p, 40, y, 660, u, 3);
      if (i === 0) NOTES.forEach(([at, text]) => p.text(-290 + 660 * at, y - 22, text, { size: 15, a: k.go(k.say("coaching-card", 45.8), 0.6) * (u > at ? 1 : 0) }));
      check(p, 424, y, 18, k.go(k.say("verified", 48.6) + i * 0.22, 0.5), C.outcome, 3);
    }
  });
}
