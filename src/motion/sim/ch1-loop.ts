import { agent } from "../kit/agent";
import { check } from "../kit/figure";
import { along, cable, display, hang, keycap, knob, lamp, unit } from "../kit/hardware";
import { C, type Pen } from "../kit/pen";
import { button, lines } from "../kit/screen";
import { type Clock, mix, smooth } from "../kit/time";

const GOAL = [-352, -72] as const;
const PRODUCT = [0, -72] as const;
const CHECK = [352, -72] as const;
const RUNS = [190, 100, 52] as const;
const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, "0")}`;

/** Ch 1.4: goal, product and verification are three machines on one circuit, and each round lands closer. */
export function outcomeLoop(p: Pen, k: Clock): void {
  const removed = k.say("removes", 33.3);
  const lost = [k.say("goal", 50.5), k.say("product", 53.2), k.say("verification", 55.4)] as const;
  const back = [k.say("without", 52.8), k.say("without", 55), k.say("goal", 58.6) - 0.6] as const;
  const [g, d, v] = lost.map((at, i) => 1 - k.during(at - 0.3, back[i]! - 0.1, 0.4)) as [number, number, number];
  const together = k.go(k.say("together", 62.2), 0.8);
  const broken = 1 - Math.min(g, d, v);

  const shown = [k.say("goal", 13.4), k.say("product", 17.4), k.say("verification", 21.8)] as const;
  const link = k.go(k.say("receipt", 25.7), 1);
  const flow = broken > 0.3 ? undefined : k.t;
  cable(p, hang(GOAL[0] + 60, 48, PRODUCT[0] - 60, 48, 20), C.dim, { until: link, a: Math.min(g, d), flow });
  cable(p, hang(PRODUCT[0] + 60, 48, CHECK[0] - 60, 48, 20), C.dim, { until: link, a: Math.min(d, v), flow });
  const home = hang(CHECK[0] + 30, 48, GOAL[0] - 30, 48, 112);
  cable(p, home, C.dim, { until: k.go(k.say("tries", 34.1) - 0.6, 1.2), a: Math.min(v, g), flow, speed: 0.4 });

  unit(p, ...GOAL, 288, 226, "goal", () => goal(p, k, together), { a: k.go(shown[0] - 0.4, 0.7) * mix(0.12, 1, g) });
  unit(p, ...PRODUCT, 288, 226, "product", () => product(p, k, removed), { a: k.go(shown[1] - 0.4, 0.7) * mix(0.12, 1, d), model: "live" });
  unit(p, ...CHECK, 288, 226, "verification", () => verification(p, k), { a: k.go(shown[2] - 0.4, 0.7) * mix(0.12, 1, v) });

  // The agent runs the circuit once for each pass. It starts in the middle, before there's anything to work with.
  const lap = (from: number, to: number): number => smooth((k.t - from) / (to - from));
  const passes: readonly (readonly [number, number])[] = [[k.say("first", 27.3) - 0.8, k.say("ten", 28.8)], [removed, k.say("minute", 35.6)], [k.say("address", 37.3), k.say("fifty-two", 40)]];
  const before = 1 - k.go(shown[0] - 0.7, 0.9);
  const at = passes.findIndex(([from, to]) => k.t >= from && k.t < to + 0.6);
  let [x, y] = [0, 126];
  if (at >= 0) {
    const u = lap(...passes[at]!);
    [x, y] = [mix(0, 352, u), 126 - Math.sin(u * Math.PI) * 14];
  } else if (k.t > passes[0]![0]) {
    const next = passes.find(([from]) => from > k.t);
    const last = passes.reduce((best, one) => (one[1] + 0.6 <= k.t ? one : best));
    const u = smooth((k.t - last[1] - 0.6) / Math.max(0.6, Math.min(1.4, (next?.[0] ?? Infinity) - last[1] - 0.6)));
    const [hx, hy] = along(home, u * 0.5);
    [x, y] = [hx * (1 - smooth((u - 0.8) * 5)), Math.min(126, hy)];
  }
  const miss = Math.max(k.during(k.say("why", 30.2), removed), k.during(k.say("address", 37.3) - 0.6, k.say("address", 37.3) + 0.4), broken);
  agent(p, mix(x, 0, before), mix(y, -30, before), { t: k.t, look: [at >= 0 ? 0.6 : 0, k.t < shown[0] ? 0 : -1], work: 1 - together, miss, reached: together, scale: mix(1, 2.4, before) });
  words(p, k, shown[0]);
}

/** Before the example, what the agent gets: tools and instructions. */
function words(p: Pen, k: Clock, end: number): void {
  const gone = 1 - k.go(end - 1, 0.5);
  [["tools", k.say("tools", 7), -230], ["instructions", k.say("instructions", 7.9), 230]].forEach(([name, at, x]) => {
    const a = k.go((at as number) - 0.2, 0.6) * gone;
    keycap(p, x as number, -30, 150, 44, name as string, { size: 16, a });
    const side = Math.sign(x as number);
    cable(p, hang((x as number) - side * 78, -30, side * 98, -30, 16), C.dim, { a, flow: k.t });
  });
}

function goal(p: Pen, k: Clock, together: number): void {
  display(p, 0, -18, 258, 124, () => {
    p.text(-112, -40, "a new customer", { size: 14, mono: true, align: "start", color: C.soft, a: k.go(k.say("customer", 14.5) - 0.3, 0.4) });
    p.text(-112, -8, "Checks out in", { size: 19, align: "start", a: k.go(k.say("checks", 15) - 0.2, 0.4) });
    p.text(-112, 20, "under a minute", { size: 19, align: "start", bold: true, a: k.go(k.say("under", 15.9) - 0.2, 0.4) });
    p.ring(98, 34, 13, C.outcome, 2.4);
    p.dot(98, 34, 7.5 * together, C.outcome);
  });
  knob(p, -96, 80, 15, 0.25, { ticks: 9 });
  p.text(-64, 80, "limit 1:00", { size: 13, mono: true, align: "start", color: C.print });
}

/** The shop. What stands between people and the receipt gets less with each pass. */
function product(p: Pen, k: Clock, removed: number): void {
  const signup = 1 - k.go(removed, 0.7);
  const form = 1 - k.go(k.say("address", 37.3) + 0.6, 0.9);
  display(p, 0, -4, 258, 160, () => {
    p.text(-112, -62, "Checkout", { size: 15, align: "start", bold: true });
    p.text(112, -62, "$48.00", { size: 14, align: "end", mono: true });
    p.line([-112, -46, 112, -46], C.line, 1);
    p.group({ a: 1 - signup }, () => {
      const fields = Math.round(mix(1, 5, form));
      for (let i = 0; i < fields; i++) p.box(0, -28 + i * 14, 224, 10, { r: 3, fill: C.raised });
      if (form < 0.5) p.text(0, -4, "address from postcode", { size: 13, mono: true, color: C.soft, a: 1 - form * 2 });
      button(p, 0, 54, 224, "Pay now", { main: true });
    });
    p.group({ a: signup, y: 14 }, () => {
      p.box(0, 0, 200, 104, { r: 8, fill: C.raised, edge: C.dim });
      p.text(0, -32, "Create an account first", { size: 13, bold: true });
      lines(p, -80, -10, [160, 160], C.line, 16, 10);
      button(p, 0, 32, 130, "Sign up", { edge: C.bad });
    });
  });
  for (let i = 0; i < 3; i++) lamp(p, -108 + i * 16, 95, i === Math.floor(k.t * 3) % 3 ? 1 : 0.1);
}

/** The timed runs, each with where its time went. */
function verification(p: Pen, k: Clock): void {
  const starts = [k.say("takes", 27.9), k.say("one", 35.4), k.say("fifty-two", 40) - 0.4];
  display(p, 0, -4, 258, 160, () => {
    p.line([-34, -64, -34, 66], C.outcome, 1.5, 0.9);
    RUNS.forEach((seconds, i) => {
      const grown = k.go(starts[i]!, 1.1);
      const y = -48 + i * 42;
      const good = seconds < 60;
      const wide = (seconds / 60) * 46 * grown;
      p.text(-118, y - 12, `pass ${i + 1}`, { size: 12, mono: true, align: "start", color: C.soft, a: grown });
      p.text(118, y - 12, clock(seconds * grown), { size: 14, mono: true, align: "end", color: good ? C.good : C.ink, a: grown });
      p.box(-80 + wide / 2, y + 6, wide, 9, { r: 2, fill: good ? C.good : C.dim });
      const slow = i === 0 ? [0.42, 0.9, k.say("sign-up", 31.5)] : [0.45, 0.85, k.say("address", 37.3) - 0.2];
      if (i < 2) p.box(-80 + ((slow[0]! + slow[1]!) / 2) * wide, y + 6, (slow[1]! - slow[0]!) * wide, 9, { r: 2, fill: C.bad, a: k.go(slow[2]!, 0.4) });
    });
    p.text(-28, 72, "1:00", { size: 12, mono: true, align: "start", color: C.outcome });
    check(p, 112, 50, 13, k.go(k.say("seconds", 40.7) + 0.2, 0.4), C.good, 2.6);
  });
}
