import { curve, item, outcome } from "../kit/figure";
import { C, type Pen } from "../kit/pen";
import { appWindow, lines } from "../kit/screen";
import { type Clock, mix } from "../kit/time";

const JOBS = [["Systems bugs", "bugs", 10.4], ["Performance", "performance", 11.0], ["Interface design", "interface", 12.5]] as const;
const RESULTS = [["Slow", "Fixed"], ["Slow", "Fast"], ["Generic", "Clear"]] as const;

/** Ch 3.1: one model for everything gives average results. Each job goes to the one that is best at it. */
export function modelRouter(p: Pen, k: Clock): void {
  const split = k.go(k.say("route", 26.4), 1.4);
  const gemini = k.say("Gemini", 36.8);
  const claude = k.say("Claude", 45.9);
  const ys = [-120, 0, 120];
  const via = [mix(0, -60, split), mix(0, -60, split), mix(0, 120, split)];
  const bad = [k.say("engineering", 16.4), k.say("slows", 17.0), k.say("generic", 21.2)];
  const good = [gemini + 0.4, gemini + 1, claude + 0.4];

  JOBS.forEach(([name, word, near], i) => {
    const at = k.say(word, near) - 0.3;
    p.text(-270, ys[i]!, name, { size: 19, align: "end", a: k.go(k.time(1.4 + i * 0.4), 0.6) * mix(0.4, 1, k.go(at, 0.5)) });
    const on = k.go(good[i]!, 0.8);
    const color = on > 0.5 ? C.ink : C.soft;
    p.line(curve(-250, ys[i]!, -86, via[i]!), color, 2.5, 1, k.go(k.say("average", 14.1) - 0.6 + i * 0.2, 1));
    p.line(curve(86, via[i]!, 262, ys[i]!), color, 2.5, 1, k.go(bad[i]! - 0.5, 0.9));
    const late = k.go(k.say("different", 26.8), 0.8);
    p.text(284, ys[i]!, RESULTS[i]![0], { size: 19, color: C.soft, align: "start", a: k.go(bad[i]!, 0.5) * (1 - late) });
    outcome(p, 284, ys[i]!, on, RESULTS[i]![1], { side: "right", a: late });
  });
  node(p, 0, mix(0, -60, split), k.t > gemini - 0.3 ? "Gemini" : split > 0.5 ? "Engineering" : "One model", k.go(k.time(0.4)));
  node(p, 0, mix(0, 120, split), k.t > claude - 0.3 ? "Claude" : "Design", k.go(k.say("route", 26.4) + 0.3, 0.8));
}

function node(p: Pen, x: number, y: number, name: string, a: number): void {
  p.box(x, y, 172, 52, { r: 9, fill: C.raised, edge: C.dim, a });
  p.text(x, y, name, { size: 19, bold: true, a });
}

const RULES = [["border: 1px solid #333", "border", 11.0], ["font-size: 13px", "font", 11.6], ["margin: 16px 24px", "margin", 12.6], ["border-radius: 8px", "upfront", 12.9]] as const;
const FEATURES = [["Follow the lesson", "user", 21.3], ["Pause and replay", "do", 21.7], ["Pick a chapter", "states", 22.4], ["See when it's finished", "exist", 22.8]] as const;

/** Ch 3.2: the handoff says what people can do, and the screen takes shape from there. */
export function mockupMorph(p: Pen, k: Clock): void {
  const strip = k.say("strip", 17.6);
  const wire = k.go(k.say("wireframe", 27.9) - 0.5, 1);
  const live = k.go(k.say("mockup", 30.0) - 0.2, 1.2);
  const tuck = k.go(k.say("tucking", 37.4), 1.6);
  const ships = k.say("ships", 42.8);
  const deleted = k.say("deleted", 45.1);

  const rules = 1 - k.go(strip, 0.8);
  p.text(-440, -130, "Layout rules", { size: 16, color: C.soft, align: "start", a: k.go(k.say("pixel", 4.7) - 0.4) * rules });
  RULES.forEach(([text, word, near], i) => item(p, -440, -84 + i * 42, text, { mono: true, size: 16, a: k.go(k.say(word, near) - 0.2, 0.5) * rules, gone: k.go(strip - 0.5 + i * 0.1, 0.5) }));
  const list = k.go(k.say("feature", 20.0) - 0.4, 0.7) * (1 - k.go(ships - 0.8, 0.7));
  p.text(-440, -130, "What people can do", { size: 16, color: C.soft, align: "start", a: list });
  FEATURES.forEach(([text, word, near], i) => p.text(-440, -84 + i * 42, text, { size: 20, align: "start", a: k.go(k.say(word, near), 0.5) * list }));

  const done = k.go(ships - 0.3, 0.7);
  p.group({ a: done }, () => {
    p.text(-440, -100, "One commit", { size: 16, color: C.soft, align: "start" });
    item(p, -440, -54, "+ lesson.tsx", { mono: true, size: 18 });
    item(p, -440, -14, "- mockup.html", { mono: true, size: 18, gone: k.go(deleted, 0.7), a: k.go(k.say("temporary", 43.8), 0.5) });
    outcome(p, -424, 54, k.go(k.say("moment", 41.6) + 1.2, 0.6), "The real screen", { side: "right" });
  });

  const stage = k.go(k.time(1), 0.8);
  appWindow(p, 190, 0, 560, 360, "Lesson", () => {
    p.text(0, 0, "Nothing to look at yet", { size: 17, color: C.dim, a: k.go(k.say("see", 7.5), 0.6) * (1 - wire) });
    p.group({ a: wire }, () => {
      const side = mix(120, 0, tuck);
      p.box(-272 + side / 2, 0, side, 318, { fill: live > 0.5 ? C.raised : C.panel, edge: C.line, a: 1 - tuck });
      lines(p, -256, -128, [74, 58, 66, 50], C.dim, 24, 6, 1 - k.go(k.say("tucking", 37.4), 0.5));
      const [cx, w, h] = [side / 2, mix(400, 548, tuck), mix(236, 312, tuck)];
      p.box(cx, mix(-24, 0, tuck), w, h, { r: 6, fill: C.bg, edge: live > 0.5 ? C.bg : C.dim });
      p.line([cx - w / 2, -24 - h / 2, cx + w / 2, -24 + h / 2], C.line, 1.5, 1 - live);
      p.line([cx - w / 2, -24 + h / 2, cx + w / 2, -24 - h / 2], C.line, 1.5, 1 - live);
      p.group({ x: cx, y: mix(-24, 0, tuck), scale: mix(0.74, 1, tuck), a: live }, () => {
        const u = ((k.t * 0.16) % 1.3) / 0.9;
        p.dot(-190, 40, 5, C.ink);
        p.line(curve(-190, 40, 175, -30), C.ink, 2.5, 1, u);
        outcome(p, 190, -30, u > 1 ? 1 : 0);
      });
      p.box(cx, 128, 400, 5, { r: 2, fill: C.line, a: 1 - tuck });
      p.box(cx - 120, 128, 160, 5, { r: 2, fill: C.soft, a: live * (1 - tuck) });
    });
  }, { a: stage });
}
