import { check, outcome } from "../kit/figure";
import { C, type Pen } from "../kit/pen";
import { type Clock, mix } from "../kit/time";

const GOALS = [
  { kind: "Security", goal: "Customers only see their own data", tool: "Scanner", said: ["customers", 9.7], with: ["scanner", 20.6], passes: 3 },
  { kind: "Performance", goal: "Page loads in under a second", tool: "Profiler", said: ["loads", 12.7], with: ["profiler", 21.5], passes: 2 },
  { kind: "Permissions", goal: "Viewers can't delete anything", tool: "Real roles", said: ["viewer", 14.8], with: ["roles", 23.9], passes: 4 },
] as const;

/** Ch 1.3: outcomes that can be checked, tools to check them, and as many passes as it takes. */
export function verifyLoop(p: Pen, k: Clock): void {
  const misses = k.say("misses", 27.0);
  const holds = k.say("holds", 32.7);
  const few = k.say("exception", 38.0);
  const step = (holds - misses) / 3;
  const up = k.go(few, 1.2);

  p.group({ y: mix(0, -76, up), scale: mix(1, 0.8, up), a: mix(1, 0.55, up * (1 - k.go(k.say("cover", 52.0), 0.8))) }, () => {
    p.text(-460, -150, "Outcome", { size: 16, color: C.soft, align: "start", a: k.go(k.say("outcome", 8.7) - 0.2) });
    p.text(90, -150, "Tool", { size: 16, color: C.soft, align: "start", a: k.go(k.say("tools", 18.4) - 0.2) });
    p.text(262, -150, "Passes", { size: 16, color: C.soft, align: "start", a: k.go(k.say("iterate", 25.4) - 0.2) });
    GOALS.forEach((row, i) => {
      const y = -84 + i * 92;
      const named = mix(0.4, 1, k.go(k.say(row.kind, [3.8, 4.6, 5.8][i]!) - 0.1, 0.6)) * k.go(k.time(0.3) + i * 0.25, 0.7);
      const said = k.go(k.say(row.said[0], row.said[1]) - 0.2, 0.6);
      p.box(0, y + 46, 920, 1, { fill: C.line, a: named * 0.8 });
      p.text(-460, y - mix(0, 15, said), row.kind, { size: 18, color: said > 0.5 ? C.soft : C.ink, align: "start", a: named });
      p.text(-460, y + 13, row.goal, { size: 21, align: "start", a: said });
      p.text(90, y, row.tool, { size: 18, align: "start", a: k.go(k.say(row.with[0], row.with[1]) - 0.2, 0.6) });
      // Every pass that misses is one short mark. The one that holds fills the outcome.
      for (let n = 0; n < row.passes - 1; n++) p.line([266 + n * 22, y - 9, 266 + n * 22, y + 9], C.bad, 3, k.go(misses + n * step, 0.4));
      outcome(p, 436, y, k.go(misses + (row.passes - 1) * step, 0.5), "", { a: said });
    });
  });

  const focused = k.say("focused", 43.2);
  p.group({ y: 128, a: k.go(focused - 0.4, 0.8) }, () => {
    p.text(-460, -20, "Focused tests, confirmed by you", { size: 16, color: C.soft, align: "start" });
    [["Authentication", "authentication", 46.3], ["Post-quantum security", "security", 47.8]].forEach(([name, word, near], i) => {
      const a = k.go(k.say(word as string, near as number) - 0.3, 0.6);
      p.box(-240 + i * 480, 28, 440, 56, { r: 9, fill: C.raised, edge: C.dim, a });
      p.text(-436 + i * 480, 28, name as string, { size: 20, align: "start", a });
      check(p, -46 + i * 480, 28, 18, k.go(k.say("sharp", 49.9) + i * 0.3, 0.5), C.ink);
    });
  });
}
