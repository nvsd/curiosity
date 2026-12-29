import { gate, outcome } from "../kit/figure";
import { C, type Pen } from "../kit/pen";
import { type Clock, mix, smooth } from "../kit/time";

const Y = -40;
const GOAL = 390;
const PEOPLE = 11;
const ALL = 200;
const ROWS = 9;

/** When each piece of work arrives, and when it gets past the gate. The gate takes them one at a time. */
function traffic(first: number, agents: number, freed: number, every: number): { arrives: number; turn: number; leaves: number }[] {
  const work: { arrives: number; turn: number; leaves: number }[] = [];
  let before = -Infinity;
  for (let i = 0; i < ALL; i++) {
    const arrives = i < PEOPLE ? first + i * every : agents + (i - PEOPLE) * 0.17;
    const queued = Math.max(arrives, before + every * 0.8);
    const leaves = queued < freed ? queued : Math.max(arrives, freed + (i % 40) * 0.07);
    before = queued;
    work.push({ arrives, turn: queued, leaves });
  }
  return work;
}

/** Ch 1.1: a gate made for the output of people can't take the output of agents, so the check moves to the outcome. */
export function guardrailBypass(p: Pen, k: Clock): void {
  const first = k.time(0.6);
  const agents = k.say("put", 14.5);
  const around = k.say("around", 24.4);
  const tokens = k.say("tokens", 26.6);
  const worse = k.say("worse", 32.7);
  const move = k.say("move", 38.7);
  const verify = k.say("verifying", 43.7);
  const every = k.time(1.25);

  const moved = k.go(move, 1.8);
  const at = mix(40, GOAL - 62, moved);
  gate(p, at, Y, 118, k.t > move + 0.9 ? "Verify" : "Approve", moved > 0.5 ? C.outcome : C.soft, k.go(k.say("guardrails", 5.0) - 3.6, 0.7), k.go(move, 0.9));
  outcome(p, GOAL, Y, k.go(verify, 0.8), "Outcome");
  p.text(-460, Y - 136, "Human output", { size: 17, align: "start", color: C.soft, a: 1 - k.go(agents - 0.7, 0.5) });
  p.text(-460, Y - 136, "Agent output", { size: 17, align: "start", a: k.go(agents - 0.2, 0.6) });

  const work = traffic(first, agents, move + 0.8, every);
  let waiting = 0;
  /** Where the line ends for a piece of work, by how long it still has to wait for its turn. */
  const place = (turn: number, t: number): number => 16 - Math.min(Math.max(0, (turn - t) / (every * 0.8)) / ROWS, 19) * 19;
  work.forEach(({ arrives, turn, leaves }, i) => {
    if (k.t < arrives) return;
    const row = i < PEOPLE ? 0 : ((i * 4) % ROWS) - 4;
    if (k.t < leaves) {
      waiting += 1;
      const x = Math.min(-480 + (k.t - arrives) * 210, place(turn, k.t));
      p.dot(x, Y + row * 22, 5.5, x < -40 ? C.soft : C.ink, smooth((k.t - arrives) / 0.4));
      return;
    }
    const start = Math.min(-480 + (leaves - arrives) * 210, place(turn, leaves));
    const u = (k.t - leaves) / 2.2;
    if (u < 1) p.dot(mix(start, GOAL - 20, u), Y + row * 22 * (1 - smooth(u)), 5.5, C.ink, 1 - smooth((u - 0.85) / 0.15));
  });
  p.text(-460, Y + 134, `${waiting} waiting`, { size: 17, align: "start", color: waiting > 12 ? C.bad : C.soft, a: k.go(k.say("piles", 17.1), 0.6) * (1 - k.go(move + 0.6, 0.6)) });

  // A way past the rule, which doesn't lead to the outcome.
  const past = 1 - k.go(move, 0.8);
  p.line([-40, Y + 104, 12, Y + 134, 70, Y + 134, 150, Y + 134], C.bad, 2.5, past, k.go(around - 0.2, 1.2));
  p.text(162, Y + 134, "Rule satisfied", { size: 17, align: "start", a: k.go(k.say("satisfied", 34.7) - 0.3, 0.6) * past });

  // What it costs against what it gets.
  const bars = k.go(tokens - 0.4, 0.7) * past;
  const spent = k.keys([tokens, 0.12], [worse + 1, 1]);
  bar(p, 148, "Tokens spent", spent, C.soft, bars);
  bar(p, 180, "Outcome", 0.04, C.outcome, k.go(worse - 0.3, 0.7) * past);
}

function bar(p: Pen, y: number, name: string, u: number, color: number, a: number): void {
  p.text(-210, y, name, { size: 17, align: "end", a });
  p.box(100, y, 580, 8, { r: 4, fill: C.raised, a });
  p.box(-190 + 290 * u, y, 580 * u, 8, { r: 4, fill: color, a });
}
