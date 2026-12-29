import { agent } from "../kit/agent";
import { check, outcome } from "../kit/figure";
import { cable, display, hang, keycap, lamp, unit } from "../kit/hardware";
import { C, type Pen } from "../kit/pen";
import { type Clock, mix, smooth } from "../kit/time";

const X = [-326, 0, 326] as const;
const NAMES = ["security", "performance", "permissions"] as const;
const GOALS = ["Only their own data", "Loads in under 1 s", "Viewers can't delete"] as const;
const TOOLS = ["2nd account", "profiler", "role logins"] as const;

/** Ch 1.3: three outcomes, each with a tool that shows an agent how far off it is. */
export function verifyLoop(p: Pen, k: Clock): void {
  const focused = k.go(k.say("focused", 58.8) - 1.6, 1);
  const goals = [k.say("customers", 10.7), k.say("page", 13.2), k.say("viewer", 15.5)];
  const tools = [k.say("second", 21), k.say("profiler", 22.8), k.say("login", 24.4)];
  const held = [k.say("again", 36) + 1, k.say("eight", 44.9) + 0.3, k.say("working", 47.4) + 0.3];
  const inside = [security, performance, permissions];
  p.group({ y: mix(-4, -62, focused), scale: mix(1, 0.74, focused) }, () => {
    X.forEach((x, i) => {
      const named = k.go(k.say(NAMES[i]!, 3.6 + i) - 0.2, 0.6);
      unit(p, x, -56, 306, 256, NAMES[i]!, () => {
        display(p, 0, -8, 278, 184, () => {
          p.text(-126, -76, GOALS[i]!, { size: 14, align: "start", a: k.go(goals[i]!, 0.5) });
          p.line([-126, -60, 126, -60], C.line, 1, k.go(goals[i]!, 0.5));
          inside[i]!(p, k, k.go(tools[i]! + 0.2, 0.6));
        }, { grid: true });
        const on = k.go(tools[i]!, 0.3);
        keycap(p, -70, 105, 130, 24, TOOLS[i]!, { dark: true, a: mix(0.25, 1, on), down: 1 - smooth(Math.abs(k.t - tools[i]!) * 4) });
        lamp(p, 30, 105, on * (1 - k.go(held[i]!, 0.3)), C.bad);
        lamp(p, 48, 105, k.go(held[i]!, 0.3), C.good);
        outcome(p, 122, 104, k.go(held[i]!, 0.6), "", { a: k.go(goals[i]!, 0.5) });
      }, { a: mix(0.18, 1, named) * k.go(0.2, 0.6) });
    });
    worker(p, k, held);
  });
  keyed(p, k, focused);
}

/** The agent goes to one tool after the other, and is plugged into the one that it uses. */
function worker(p: Pen, k: Clock, held: readonly number[]): void {
  const starts = [k.say("give", 18.2), k.say("page", 37.2) - 0.5, k.say("viewer's", 45.7) - 0.4];
  const x = k.keys([starts[1]!, X[0]], [starts[1]! + 1, X[1]], [starts[2]!, X[1]], [starts[2]! + 1, X[2]], [held[2]! + 1, X[2]], [held[2]! + 2.2, 0]);
  const here = k.t < starts[1]! ? 0 : k.t < starts[2]! ? 1 : 2;
  const a = k.go(starts[0]!, 0.7);
  const done = k.go(held[2]! + 1, 0.8);
  const misses = [k.during(k.say("leak", 33.2), k.say("closes", 34.4)), k.during(k.say("four", 38.4), k.say("fixes", 39.9)), 0];
  const iterating = k.go(k.say("iterate", 28), 0.4);
  if (done < 0.5) cable(p, hang(x - 34, 118, X[here]! - 70, 66, 18), C.dim, { a: a * iterating * (1 - done * 2), flow: k.t, speed: 1.1 });
  agent(p, x, 138, { t: k.t, look: [0, -1], work: iterating * (1 - done), miss: misses[here], reached: done, a });
}

/** Ben asks for an order that isn't his. */
function security(p: Pen, k: Clock, a: number): void {
  const [asks, gets, closes, again] = [k.say("asks", 29.9), k.say("gets", 31.9), k.say("closes", 34.4), k.say("asks", 35.6)];
  const row = (y: number, who: string, call: string, code: string, color: number, at: number): void => {
    p.text(-126, y, who, { size: 13, mono: true, align: "start", color: C.soft, a: a * k.go(at, 0.3) });
    p.text(-88, y, call, { size: 13, mono: true, align: "start", a: a * k.go(at, 0.3) });
    p.text(126, y, code, { size: 13, mono: true, align: "end", color, a: a * k.go(at + 0.5, 0.3) });
  };
  row(-40, "ana", "GET /orders/1042", "200", C.good, k.say("account", 21.4));
  row(-16, "ben", "GET /orders/1042", "200", C.bad, asks);
  p.text(-88, 8, "leak: ana's address, card", { size: 12, mono: true, align: "start", color: C.bad, a: k.go(gets, 0.4) });
  p.text(-126, 34, "+ where owner = caller", { size: 13, mono: true, align: "start", color: C.soft, a: k.go(closes, 0.4) });
  row(62, "ben", "GET /orders/1042", "404", C.good, again);
}

const LOAD = [["html", 0, 0.12, 0.12], ["query", 0.12, 1.22, 0.2], ["images", 0, 1.5, 0.34], ["script", 0.3, 0.42, 0.28]] as const;

/** What a page waits for, before and after two fixes. */
function performance(p: Pen, k: Clock, a: number): void {
  const query = k.go(k.say("query", 40.8), 0.9);
  const images = k.go(k.say("images", 42.6), 0.9);
  const ran = k.go(k.say("takes", 37.6) - 0.3, 1.2);
  const total = mix(mix(2.4, 1.6, query), 0.8, images);
  const px = 72;
  LOAD.forEach(([name, from, long, short], i) => {
    const wide = i === 1 ? mix(long, short, query) : i === 2 ? mix(long, short, images) : mix(long, short, query);
    const start = i === 2 ? mix(mix(0.9, 0.1, query), 0.44, images) : from;
    const y = -38 + i * 21;
    p.text(-126, y, name, { size: 12, mono: true, align: "start", color: C.soft, a });
    p.box(-72 + (start + (wide * ran) / 2) * px, y, wide * ran * px, 8, { r: 2, fill: wide > 0.9 ? C.bad : C.ink, a });
  });
  p.line([-72 + px, -48, -72 + px, 40], C.outcome, 1.5, a);
  p.text(-72 + px, 48, "1 s", { size: 12, mono: true, color: C.outcome, a });
  p.number(92, 62, String(Math.floor(total)), 26, total < 1 ? C.good : C.ink, 2.4, a * ran);
  p.dot(107, 74, 2, total < 1 ? C.good : C.ink, a * ran);
  p.number(121, 62, String(Math.round((total % 1) * 10) % 10), 26, total < 1 ? C.good : C.ink, 2.4, a * ran);
}

/** Who can do what. */
function permissions(p: Pen, k: Clock, a: number): void {
  const off = k.go(k.say("stops", 47), 0.4);
  ["see", "edit", "add", "delete"].forEach((name, i) => p.text(-40 + i * 50, -40, name, { size: 12, mono: true, color: C.soft, a }));
  ["owner", "editor", "viewer"].forEach((role, r) => {
    const y = -12 + r * 34;
    p.text(-126, y, role, { size: 13, mono: true, align: "start", a });
    for (let i = 0; i < 4; i++) {
      const tried = k.go(k.say("login", 24.4) + 0.4 + r * 0.25 + i * 0.1, 0.3);
      const isWrong = r === 2 && i === 3;
      const may = r === 0 || (r === 1 && i < 2) || i === 0 || (isWrong && off < 0.5);
      p.box(-40 + i * 50, y, 36, 22, { r: 4, fill: may ? (isWrong ? C.bad : C.dim) : C.panel, edge: may ? undefined : C.line, a: a * tried });
      if (isWrong && off > 0.5) p.line([98, y + 7, 122, y - 7], C.good, 2, a);
    }
  });
}

/** Two tests that a person confirms, each behind its own key. */
function keyed(p: Pen, k: Clock, a: number): void {
  if (a <= 0.01) return;
  unit(p, 0, 138, 760, 108, "focused tests", () => {
    ["authentication", "post-quantum"].forEach((name, i) => {
      const at = k.say(name === "authentication" ? "authentication" : "security", i ? 63.9 : 61.9);
      const turn = k.go(at + 0.4, 0.6);
      p.group({ x: -186 + i * 372, y: 12 }, () => {
        display(p, -36, 0, 236, 58, () => {
          p.text(-104, -13, name, { size: 15, mono: true, align: "start", a: k.go(at - 0.3, 0.4) });
          p.text(-104, 13, i ? "hybrid key exchange" : "sign in, expire, revoke", { size: 12, mono: true, align: "start", color: C.soft, a: k.go(at, 0.4) });
          check(p, 96, 0, 18, k.go(at + 1, 0.4), C.good, 3);
        });
        p.dot(126, 2, 25, C.shellDeep);
        p.dot(126, 0, 23, C.dial);
        const angle = mix(-Math.PI / 2, 0, turn);
        p.line([126 - Math.cos(angle) * 14, -Math.sin(angle) * 14, 126 + Math.cos(angle) * 14, Math.sin(angle) * 14], C.ink, 5);
      });
    });
  }, { a, model: "confirmed by you" });
}
