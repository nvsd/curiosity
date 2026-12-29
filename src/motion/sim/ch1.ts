import { agent, smallAgent } from "../kit/agent";
import { outcome } from "../kit/figure";
import { cable, display, hang, jack, keycap, knob, lamp, meter, unit } from "../kit/hardware";
import { C, type Pen } from "../kit/pen";
import { type Clock, mix, smooth } from "../kit/time";

const Y = -58;
const GOAL = 408;
const PEOPLE = 9;
const ALL = 170;
const ROWS = 7;
const CHANGES = ["checkout copy", "retry webhook", "cart total", "tax rounding", "address form", "guest order", "refund email", "card expiry"] as const;

interface Work {
  arrives: number;
  turn: number;
  leaves: number;
}

/** When each change arrives, and when it gets past the gate. The gate takes them one at a time. */
function traffic(first: number, agents: number, freed: number, every: number): Work[] {
  const work: Work[] = [];
  let before = -Infinity;
  for (let i = 0; i < ALL; i++) {
    const arrives = i < PEOPLE ? first + i * every : agents + (i - PEOPLE) * 0.21;
    const queued = Math.max(arrives, before + every * 0.8);
    const leaves = queued < freed ? queued : Math.max(arrives, freed + (i % 48) * 0.06);
    before = queued;
    work.push({ arrives, turn: queued, leaves });
  }
  return work;
}

/** Ch 1.1: a gate made for the output of people can't take the output of agents, so the check moves to the outcome. */
export function guardrailBypass(p: Pen, k: Clock): void {
  const agents = k.say("dozen", 3.6);
  const move = k.say("move", 50.4);
  const every = k.time(1.3);
  const moved = k.go(move, 1.8);
  const gateX = mix(70, GOAL - 118, moved);

  sources(p, k, agents);
  const work = traffic(k.time(0.5), agents + 0.6, move + 0.9, every);
  const place = (turn: number, t: number): number => 4 - Math.min(Math.max(0, (turn - t) / (every * 0.8)) / ROWS, 9.6) * 27;
  work.forEach(({ arrives, turn, leaves }, i) => {
    if (k.t < arrives) return;
    const row = i < PEOPLE ? 0 : ((i * 3) % ROWS) - 3;
    const from = i < PEOPLE ? -330 : -300;
    if (k.t < leaves) {
      cartridge(p, Math.min(from + (k.t - arrives) * 190, place(turn, k.t)), Y + row * 17, i, smooth((k.t - arrives) / 0.3), turn - k.t > 24);
      return;
    }
    const start = Math.min(from + (leaves - arrives) * 190, place(turn, leaves));
    const u = (k.t - leaves) / 2.1;
    if (u < 1) cartridge(p, mix(start, GOAL - 24, u), Y + row * 17 * (1 - smooth(u * 1.1)), i, 1 - smooth((u - 0.86) / 0.14), false);
  });

  const beat = ((k.t - k.time(0.5)) / (every * 0.8)) % 1;
  gate(p, k, gateX, moved, k.t > agents && k.t < move ? smooth(1 - Math.abs(beat - 0.2) * 7) : 0);
  outcome(p, GOAL, Y, k.go(k.say("verifying", 55.3), 0.9), "Paid order");
  sums(p, k, agents, move);
}

/** One change: a small cartridge with its number. */
function cartridge(p: Pen, x: number, y: number, i: number, a: number, isRetry: boolean): void {
  p.box(x, y + 1.5, 24, 14, { r: 3, fill: C.shellDeep, a });
  p.box(x, y, 24, 13, { r: 3, fill: isRetry ? C.shell : C.key, a });
  p.box(x - 7, y, 3, 7, { r: 1, fill: isRetry ? C.bad : C.print, a });
  p.box(x + 3, y - 2, 11, 1.8, { fill: C.shellDeep, a });
  p.box(x + 1.5 - (i % 3), y + 2, 8 - (i % 3) * 2, 1.8, { fill: C.shellDeep, a });
}

/** Where the changes come from: one desk, and then a rack of a dozen agents. */
function sources(p: Pen, k: Clock, agents: number): void {
  const gone = k.go(agents - 0.5, 0.6);
  unit(p, -410, Y, 150, 118, "one person", () => {
    display(p, 0, -4, 118, 52, () => {
      const typed = (k.t * 0.55) % 1;
      for (let i = 0; i < 4; i++) p.box(-46 + (i % 2) * 8 + (74 - i * 9) / 2, -15 + i * 10, 74 - i * 9, 3, { r: 1.5, fill: i === 3 ? C.ink : C.dim, a: i === 3 ? typed : 0.8 });
    });
    for (let i = 0; i < 6; i++) keycap(p, -45 + i * 18, 40, 13, 11, "", { down: Math.floor(k.t * 5) % 6 === i ? 1 : 0 });
  }, { a: k.go(0, 0.5) * (1 - gone) });
  unit(p, -410, Y, 150, 178, "12 agents", () => {
    for (let i = 0; i < 12; i++) {
      const [x, y] = [-46 + (i % 3) * 46, -46 + Math.floor(i / 3) * 38];
      smallAgent(p, x, y, 31, { t: k.t, seed: i, lit: 0.55 + 0.45 * Math.sin(k.t * 6 + i * 1.9), toward: [1, 0] });
    }
  }, { a: k.go(agents - 0.1, 0.6) });
}

/** The reviewer's machine. Later it stands at the end, and checks the outcome instead. */
function gate(p: Pen, k: Clock, x: number, moved: number, press: number): void {
  const isVerify = moved > 0.5;
  const shown = k.go(k.time(0.2), 0.5);
  unit(p, x, Y, 104, 214, isVerify ? "verify" : "approve", () => {
    display(p, 0, -32, 80, 88, () => {
      const first = Math.floor(k.t / 1.05);
      if (isVerify) {
        ["open", "pay", "receipt"].forEach((step, i) => {
          p.text(-32, -26 + i * 25, step, { size: 12, mono: true, align: "start" });
          p.dot(30, -26 + i * 25, 3.5, C.outcome, k.go(k.say("verifying", 55.3) + i * 0.35, 0.3));
        });
      } else for (let i = 0; i < 4; i++) {
        const name = CHANGES[(first + i) % CHANGES.length]!;
        p.text(-34, -30 + i * 20, name.split(" ")[0]!, { size: 12, mono: true, align: "start", color: i === 0 ? C.ink : C.dim });
      }
    });
    keycap(p, 0, 48, 74, 34, isVerify ? "outcome" : "ok", { down: press, dark: isVerify });
    lamp(p, -24, 87, isVerify ? 0 : 1 - press, C.bad);
    lamp(p, 0, 87, press);
    lamp(p, 24, 87, moved, C.outcome);
  }, { a: shown });
}

/** What the line costs. */
function sums(p: Pen, k: Clock, agents: number, move: number): void {
  const freed = k.go(move + 1, 1.6);
  const waiting = (1 - freed) * k.keys([agents, 0], [k.say("waiting", 23.6), 152], [k.say("friday", 24.8), 152], [k.say("sixty", 27.7), 760]);
  const tokens = k.say("tokens", 38.1);
  const worse = k.say("worse", 43.8);
  unit(p, -60, 142, 850, 88, "", () => {
    const cell = (x: number, name: string, value: string, from: number, color: number = C.ink): void => {
      p.text(x, -29, name, { size: 12, mono: true, align: "start", color: C.print });
      display(p, x + 52, 9, 104, 42, () => p.number(0, 0, value, 22, color, 2.2, k.go(from, 0.4)));
    };
    cell(-405, "arrive / day", "200", k.say("arithmetic", 15.8));
    cell(-285, "clear / day", "48", k.say("clears", 19.4));
    cell(-165, "waiting", String(Math.round(waiting)), k.say("leaves", 21.7), freed > 0.9 ? C.ink : C.bad);
    knob(p, -8, 6, 21, k.keys([agents, 0.1], [tokens, 0.55], [worse, 1], [move + 1, 1], [move + 3, 0.3]), { ticks: 13 });
    p.text(34, -29, "tokens", { size: 12, mono: true, align: "start", color: C.print });
    display(p, 154, -8, 240, 16, () => meter(p, -116, 0, 232, 34, k.keys([agents, 0.03], [tokens - 1, 0.35], [worse + 1, 1], [move + 1, 1], [move + 3, 0.3]), C.ink, { height: 8 }), { r: 3 });
    p.text(34, 12, "outcome", { size: 12, mono: true, align: "start", color: C.print });
    display(p, 154, 30, 240, 16, () => meter(p, -116, 0, 232, 34, k.keys([move + 1, 0.03], [k.say("verifying", 55.3) + 1.8, 1]), C.outcome, { height: 8 }), { r: 3 });
    jack(p, 312, -2, "in");
    jack(p, 368, -2, "out");
  }, { a: k.go(0.2, 0.6) });
  const joined = k.go(agents, 0.6);
  const reached = k.go(k.say("verifying", 55.3) + 0.8, 0.6);
  agent(p, 428, 142, { t: k.t, look: [k.t < move ? -1 : -0.2, k.t < move ? -0.3 : -1], work: 1 - reached, miss: k.go(worse, 0.4) * (1 - k.go(move, 0.4)), reached, a: joined });
  cable(p, hang(308, 140, 388, 146, 20), C.dim, { a: joined, flow: k.t });
}
