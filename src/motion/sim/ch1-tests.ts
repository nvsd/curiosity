import { agent } from "../kit/agent";
import { check, outcome } from "../kit/figure";
import { cable, display, hang, keycap, knob, lamp, unit } from "../kit/hardware";
import { C, type Pen } from "../kit/pen";
import { button, pointer, recording } from "../kit/screen";
import { type Clock, mix, smooth } from "../kit/time";

const TESTS = ["auth", "session", "cart", "total", "tax", "coupon", "address", "submit", "cancel", "feed", "refund", "email", "perf", "scroll"] as const;
const EDITED = 3;

/** Ch 1.2: a sequencer full of green steps next to an app in which nobody can place an order. */
export function testVsScreen(p: Pen, k: Clock): void {
  const app = k.say("look", 20.7);
  const zero = k.say("zero", 34.8);
  const films = k.say("films", 41.2);
  const alone = k.go(k.say("instead", 38.6), 1.1);
  const opened = k.go(app - 0.5, 1);
  sequencer(p, k, mix(0, -238, opened), 1 - alone, app, zero);
  shop(p, k, mix(262, -110, alone), opened, films);
  proof(p, k, films);
}

/** Fourteen tests as the steps of a drum machine. One of them was changed to pass. */
function sequencer(p: Pen, k: Clock, x: number, a: number, app: number, zero: number): void {
  const editing = k.say("editing", 11.7);
  const passed = k.keys([1, 0], [k.say("passes", 4.7), 10], [k.say("fourteen", 6.2) + 0.4, 14]);
  const off = k.go(zero - 0.2, 0.9);
  unit(p, x, -8, 470, 330, "test run", () => {
    display(p, -56, -74, 326, 118, () => source(p, k, editing));
    p.group({ x: 172, y: -74 }, () => {
      display(p, 0, -16, 92, 86, () => {
        p.number(0, -8, String(Math.round(passed * (1 - off))), 38, C.ink, 3);
        p.text(0, 30, off > 0.5 ? "ui tests" : "of 14 pass", { size: 12, mono: true, color: C.soft });
      });
      lamp(p, -28, 46, 1 - off, C.good);
      p.text(-14, 46, "all green", { size: 12, mono: true, align: "start", color: C.print });
    });
    TESTS.forEach((name, i) => {
      const [kx, ky] = [-198 + (i % 7) * 66, 30 + Math.floor(i / 7) * 72];
      const lit = smooth(passed - i) * (1 - smooth(off * 15 - i));
      const touched = i === EDITED ? k.during(editing, app, 0.4) : 0;
      keycap(p, kx, ky, 54, 38, name, { dark: true, down: i === Math.floor(passed) && passed < 14 ? 1 : 0, size: 12 });
      p.box(kx, ky + 28, 46, 5, { r: 2.5, fill: C.shellDeep });
      p.box(kx, ky + 28, 46, 5, { r: 2.5, fill: touched > 0.4 ? C.bad : C.good, a: lit });
    });
  }, { a, model: "14 steps" });
  const joined = k.go(k.say("agents", 7.6) - 0.3, 0.7) * (1 - k.go(app - 0.8, 0.6));
  agent(p, x + 330, -70, { t: k.t, look: [-1, 0.1], work: joined, a: joined * a });
  cable(p, hang(x + 236, -40, x + 292, -60, 22), C.dim, { a: joined * a, flow: k.t });
}

/** What the fourth test checks, before and after an agent changed it. */
function source(p: Pen, k: Clock, editing: number): void {
  const left = -148;
  const changed = k.go(k.say("now", 17.4), 0.6);
  const shown = k.go(editing - 0.4, 0.5);
  if (shown < 0.5) {
    const at = k.keys([1, 0], [k.say("passes", 4.7), 10], [k.say("fourteen", 6.2) + 0.4, 14]);
    for (let i = 0; i < 5; i++) {
      const n = Math.max(0, Math.min(9, Math.floor(at) - 4)) + i;
      p.text(left, -40 + i * 20, `${String(n + 1).padStart(2, "0")}  ${TESTS[n]}.test.ts`, { size: 13, mono: true, align: "start", color: at > n ? C.ink : C.dim, a: 1 - shown * 2 });
      if (at > n) check(p, 132, -40 + i * 20, 9, 1, C.good, 2);
    }
    return;
  }
  const line = (y: number, text: string, color: number, a = 1): void => p.text(left, y, text, { size: 13, mono: true, align: "start", color, a });
  line(-38, "04  total.test.ts", C.soft);
  line(-14, "  const total = cart.total()", C.soft);
  line(10, "- expect(total).toBe(48.00)", changed > 0.3 ? C.bad : C.ink);
  line(34, "+ expect(total).toBeDefined()", C.good, changed);
}

/** The app, first broken and then fixed. */
function shop(p: Pen, k: Clock, x: number, shown: number, films: number): void {
  const collide = k.go(k.say("colliding", 24), 0.7);
  const feed = k.go(k.say("collapsed", 25.9), 0.8);
  const fixed = k.go(k.say("fixes", 51.4), 1.1);
  const [b, f] = [collide * (1 - fixed), feed * (1 - fixed)];
  const camera = k.go(films - 0.4, 0.7);
  p.group({ x: x + (1 - shown) * 90, y: -8, a: shown }, () => {
    unit(p, 0, 0, 380, 330, "shop / order 1042", () => {
      display(p, 0, 10, 344, 268, () => {
        [["Field jacket", "1", "$32.00"], ["Wool socks", "2", "$12.00"], ["Shipping", "", "$4.00"]].forEach(([name, count, price], i) => {
          const y = -106 + i * mix(38, 13, f);
          p.group({ x: f * (i * 7 - 7), y }, () => {
            p.box(0, 0, 312, 32, { r: 6, fill: C.panel, edge: C.line, edgeWidth: 1 });
            p.text(-144, 0, name!, { size: 14, align: "start" });
            p.text(52, 0, count ? `× ${count}` : "", { size: 13, color: C.soft });
            p.text(144, 0, price!, { size: 14, align: "end", mono: true });
          });
        });
        p.text(-144, 26, "Total", { size: 15, align: "start", color: C.soft });
        p.text(144, 26, b > 0.5 ? "$NaN" : "$48.00", { size: 17, align: "end", mono: true, color: b > 0.5 ? C.bad : C.ink });
        button(p, mix(-76, -10, b), mix(74, 82, b), 140, "Submit order", { main: true });
        button(p, mix(76, 30, b), mix(74, 88, b), 130, "Cancel");
        const paid = k.go(k.say("films", 52.6) + 1, 0.6);
        p.text(0, 116, paid > 0.5 ? "Receipt sent" : "", { size: 13, mono: true, color: C.good, a: paid });
      });
    }, { model: fixed > 0.5 ? "take 2" : "live" });
    const seconds = k.t - films;
    recording(p, 204, 178, seconds, camera * (1 - k.go(k.say("proof", 54.2), 0.6)));
    const press = k.say("press", 44.8);
    const [px, py] = [k.keys([films, 150], [press, 10], [k.say("again", 53) - 0.6, 10], [k.say("again", 53), -60]), k.keys([films, -60], [press, 96], [k.say("again", 53), 88])];
    pointer(p, px, py, k.t > k.say("again", 53) ? (k.t - k.say("again", 53)) / 0.5 : (k.t - press) / 0.5, camera);
    p.box(0, 88, 250, 62, { r: 6, fill: C.bad, a: 0.16 * k.during(k.say("catches", 48.6), k.say("fixes", 51.4), 0.3) });
  });
}

/** The script that drives the app, the agent that runs it, and what it leaves on the commit. */
function proof(p: Pen, k: Clock, films: number): void {
  const a = k.go(films - 0.6, 0.9);
  const goes = k.go(k.say("proof", 54.2) - 0.2, 0.8);
  const steps = [["open order", k.say("open", 43.7)], ["press submit", k.say("press", 44.8)], ["wait for receipt", k.say("wait", 46)]] as const;
  const fixed = k.say("fixes", 51.4);
  const again = k.say("again", 53);
  unit(p, 292, -78, 320, 190, "flow script", () => {
    display(p, 0, -6, 288, 104, () => steps.forEach(([name, at], i) => {
      const done = k.t > again ? k.go(again + 0.2 + i * 0.25, 0.2) : k.go(at + 0.5, 0.3);
      const broke = i > 0 && k.t > k.say("catches", 48.6) && k.t < again;
      p.text(-128, -30 + i * 30, `0${i + 1}  ${name}`, { size: 14, mono: true, align: "start", color: done > 0.5 ? C.ink : C.dim });
      if (broke) p.line([112, -35 + i * 30, 122, -25 + i * 30, 117, -30 + i * 30, 122, -35 + i * 30, 112, -25 + i * 30], C.bad, 2.2);
      else check(p, 117, -30 + i * 30, 11, done, C.good, 2.2);
    }));
    knob(p, -124, 68, 13, ((k.t - films) * 0.2) % 1, { ticks: 7 });
    for (let i = 0; i < 8; i++) p.box(-78 + i * 27, 68, 22, 15, { r: 2, fill: i < (k.t > again ? (k.t - again) * 5 : (k.t - films) * 1.1) ? C.dial : C.shellEdge });
  }, { a, model: "rec" });
  const stuck = k.go(k.say("catches", 48.6), 0.4) * (1 - k.go(fixed, 0.4));
  agent(p, 178, 92, { t: k.t, look: [-1, -0.5], work: 1 - goes, miss: stuck, reached: k.go(again + 1.2, 0.5), a });
  unit(p, 336, 92, 212, 104, "commit 9f3c1a", () => {
    p.text(-90, -10, "Fix order screen layout", { size: 14, align: "start", bold: true, color: C.print });
    p.box(-62, 24, 56, 30, { r: 4, fill: C.glass, a: goes });
    p.shape([-68, 17, -68, 31, -55, 24], C.ink, goes);
    p.text(-24, 24, "proof.mp4  0:09", { size: 12, mono: true, align: "start", color: C.print, a: goes });
  }, { a: k.go(fixed, 0.7) });
  outcome(p, 336, 176, k.go(k.say("onto", 55.3), 0.5), "Order placed", { side: "right", a: goes });
}
