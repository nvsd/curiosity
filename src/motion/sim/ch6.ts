import { check, item, outcome } from "../kit/figure";
import { C, type Pen } from "../kit/pen";
import { appWindow, button, pointer, shot } from "../kit/screen";
import { type Clock, mix } from "../kit/time";

const STAGES = ["Outcome", "Mockup", "Build", "Proof", "Merge"];
const RUNS = [["Search filters", "Merged"], ["Billing export", "Needs review"], ["Order screen", "Running"]] as const;

/** Ch 6.1: a day from the outcome to the merge, with the outcome in sight all along. */
export function bwfGitRiver(p: Pen, k: Clock): void {
  const lay = k.say("lay", 9.8);
  const mockup = k.say("first", 17.4);
  const next = k.say("next", 29.9);
  const proof = k.say("captures", 35.3);
  const job = k.say("job", 47.4);
  const merge = k.say("merge", 55.1);
  const starts = [lay, mockup, next, proof, job];
  const y = 38;

  p.group({ a: k.go(k.time(0.3), 0.8) }, () => {
    const until = k.keys([lay, 0], [mockup, 0.25], [next, 0.5], [proof, 0.75], [job, 0.94], [merge, 1]);
    p.line([-400, -168, 400, -168], C.line, 2);
    p.line([-400, -168, 400, -168], C.ink, 2.5, 1, until);
    STAGES.forEach((name, i) => {
      const x = -400 + i * 200;
      const on = k.go(starts[i]!, 0.5);
      if (i === 4) outcome(p, x, -168, k.go(merge, 0.5));
      else p.dot(x, -168, 6, on > 0.5 ? C.ink : C.dim);
      p.text(x, -138, name, { size: 17, color: on > 0.5 ? C.ink : C.soft });
    });
  });
  const intro = k.during(k.say("twenty-four-hour", 4.1) - 0.4, lay - 0.4, 0.6);
  p.number(0, y, "24", 120, C.ink, 7, intro);
  p.text(0, y + 96, "hours, one change", { size: 20, color: C.soft, a: intro });

  p.group({ y, a: k.during(lay - 0.1, mockup - 0.3, 0.6) }, () => {
    p.text(-320, -70, "What people get", { size: 16, color: C.soft, align: "start" });
    p.text(-320, -34, "See what every agent is doing, live", { size: 26, bold: true, align: "start", a: k.go(k.say("outcome", 11.1) - 0.6, 0.6) });
    ["Assets", "Big decisions"].forEach((name, i) => {
      const a = k.go(k.say(i ? "decisions" : "assets", i ? 15.2 : 14.1) - 0.2, 0.5);
      check(p, -310, 36 + i * 44, 14, a, C.ink);
      p.text(-284, 36 + i * 44, `${name} tracked`, { size: 19, align: "start", a });
    });
  });

  // One window all the way: a sketch, then a mockup, then the real thing inside the app.
  const real = k.go(next - 0.2, 0.9);
  const shots = k.go(k.say("four", 38.8) - 0.6, 0.8);
  const live = k.go(k.say("live", 19.5) - 0.2, 0.8);
  const twice = k.say("twice", 21.4);
  p.group({ y, a: k.go(mockup, 0.8) * (1 - shots) }, () => {
    const version = k.t < k.say("iterated", 20.3) ? 1 : k.t < twice + 0.4 ? 2 : 3;
    appWindow(p, mix(-150, 0, real), 0, mix(480, 600, real), 256, real > 0.5 ? "Local app, signed in" : `Mockup ${version}`, () => {
      RUNS.forEach(([name, state], i) => {
        const [row, wide] = [-66 + i * mix(56, 63, k.go(twice, 0.6)), mix(430, 540, real)];
        p.box(0, row, wide, 48, { r: 7, fill: live > 0.5 ? C.raised : C.panel, edge: live > 0.5 ? C.raised : C.dim });
        p.text(-wide / 2 + 18, row, name, { size: 18, align: "start", a: live });
        p.text(wide / 2 - 18, row, state, { size: 16, color: C.soft, align: "end", a: live * k.go(k.say("iterated", 20.3), 0.6) });
      });
    });
    const checks = k.say("checks", 26.8);
    const ring = k.go(k.say("changes", 23.8) - 0.3, 0.7) * (1 - k.go(next - 0.5, 0.4));
    p.ring(290, 0, 66, C.line, 5, ring);
    p.ring(290, 0, 66, C.ink, 5, ring, 0, k.go(checks - 0.4, k.say("ring", 28.6) - checks + 0.8));
    p.text(290, 0, "main", { size: 20, a: ring });
  });

  const linked = k.go(k.say("linked", 41.7) - 0.3, 0.7);
  p.group({ y, a: shots * (1 - k.go(job - 0.6, 0.6)) }, () => {
    for (let i = 0; i < 4; i++) shot(p, -330 + i * 220, mix(0, -26, linked), 200, i, { a: k.go(k.say("four", 38.8) - 0.2 + i * 0.35, 0.5) });
    p.text(-430, 78, "Show live agent status", { size: 21, bold: true, align: "start", a: linked });
    item(p, -430, 122, "+ status-window.tsx", { mono: true, size: 17, a: linked });
    item(p, -120, 122, "- mockup.html", { mono: true, size: 17, a: k.go(k.say("mockup", 44.3) - 0.3, 0.5), gone: k.go(k.say("deleted", 45.0), 0.7) });
  });

  p.group({ y: y + 6, scale: 0.88, a: k.go(job, 0.8) }, () => {
    appWindow(p, 0, 0, 760, 300, "Show live agent status", () => {
      [["The change", k.say("page", 50.3)], ["The proof", k.say("proof", 51.9)], ["The outcome", k.say("solved", 53.5)]].forEach(([name, at], i) => {
        const on = k.go(at as number, 0.5);
        p.text(-316, -84 + i * 46, name as string, { size: 20, align: "start", a: mix(0.5, 1, on) });
        check(p, -340, -84 + i * 46, 15, on, C.ink);
      });
      for (let i = 0; i < 4; i++) shot(p, 95 + (i % 2) * 180, -62 + Math.floor(i / 2) * 112, 164, i);
      button(p, -285, 86, 130, k.t > merge + 0.2 ? "Merged" : "Merge", { main: true });
    });
    pointer(p, k.keys([k.say("confirm", 52.6), 60], [merge - 0.1, -270]), k.keys([k.say("confirm", 52.6), 40], [merge - 0.1, 104]), (k.t - merge) / 0.5, k.go(k.say("confirm", 52.6), 0.4));
  });
}
