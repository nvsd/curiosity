import { agent, burst, check, cross, eye, lines } from "../kit/cast";
import { C, type Pen } from "../kit/pen";
import { chance, type Clock, mix, smooth } from "../kit/time";

const SPIKES = [-250, 10, 270];
const ROOT = { x: 10, y: 330 };

/** Ch 5.1: a bandage on the first spike, while the others grow. Below them is one cause. */
export function rootCauseTree(p: Pen, k: Clock): void {
  const loud = k.say("loudest", 5.1);
  const slap = k.say("slap", 6.3);
  const ignore = k.say("ignore", 9.5);
  const three = k.say("Three", 16.4);
  const grow = k.say("compound", 23.6);
  const burn = k.say("burn", 26.5);
  const dive = k.say("dive", 32.6);
  const root = k.say("root", 35.3);
  const trace = k.say("trace", 41.7);
  const shared = k.say("shared", 43.1);
  const fix = k.say("Fix", 45.0) + 0.3;
  const flat = k.say("flattens", 48.5);
  const slip = k.say("slip", 55.9);

  const heal = k.go(flat - 1, 1.6);
  const fire = k.go(grow - 0.4, burn - grow + 0.6) * (1 - k.go(dive - 0.4, 1.2) * 0.4) * (1 - heal);
  const shake = k.hit(burn, 0.9) * 7;
  const y = k.keys([dive - 0.3, 20], [root + 0.4, 210], [fix + 0.8, 210], [flat - 0.2, 24]);
  p.camera(k.sway(1, 30) * shake, y + k.sway(2, 32) * shake, k.keys([0, 1.2], [k.time(4), 1.02], [dive - 0.3, 1.02], [root, 0.86], [fix, 0.86], [flat, 1.02]));

  const base = 100;
  const heights = [
    mix(150, 175, fire) * k.go(k.time(1.5), 1),
    mix(46, 230, k.go(three, 1) * 0.35 + fire * 0.65) * k.go(k.time(2.2), 1),
    mix(34, 270, k.go(three + 0.3, 1) * 0.3 + fire * 0.7) * k.go(k.time(2.8), 1),
  ];
  const wave = (x: number): number => {
    let up = Math.sin(x * 0.045 + k.t * 2.2) * 5 + Math.sin(x * 0.11 - k.t * 3.1) * 3;
    SPIKES.forEach((at, i) => {
      up += heights[i]! * Math.exp(-(((x - at) / 30) ** 2)) * (1 - heal);
    });
    return base - up;
  };
  const line: number[] = [];
  for (let x = -640; x <= 640; x += 5) line.push(x, wave(x));
  const color = heal > 0.5 ? C.good : fire > 0.45 ? C.bad : C.cool;
  p.glow(0, base - 60, 560, C.bad, 0.4 * fire);
  p.shape([...line, 640, base + 40, -640, base + 40], color, 0.13);
  p.box(0, base + 62.4, 1280, 44, { fill: color, toAlpha: 0, a: 0.13 });
  p.line(line, color, 4.5);
  p.box(0, base - 138, 1000, 1.6, { fill: C.bad, a: 0.5 * k.go(three, 0.8) * (1 - heal) });
  p.text(-470, base - 152, "SLO", { size: 15, bold: true, color: C.bad, align: "start", a: k.go(three, 0.8) * (1 - heal) });
  for (let i = 0; i < 22; i++) {
    const age = (k.t * (0.5 + chance(i) * 0.5) + chance(i + 40)) % 1;
    p.dot(SPIKES[i % 3]! + (chance(i + 3) - 0.5) * 70, base - heights[i % 3]! * 0.6 - age * 150, 5 * (1 - age), i % 2 ? C.warm : C.bad, fire * (1 - age));
  }

  // The warnings that nobody looks at.
  [1, 2].forEach((i) => {
    const up = base - heights[i]! - 34 + Math.sin(k.t * 3 + i) * 3;
    const shown = k.go(k.say("smaller", 10.2) - 0.4 + i * 0.2, 0.4) * (1 - k.go(three - 0.4));
    p.box(SPIKES[i]!, up, 88, 30, { r: 15, fill: C.raised, edge: C.warm, a: shown });
    p.text(SPIKES[i]!, up, "optional", { size: 15, color: C.warm, a: shown });
  });

  // A bandage where it's loudest.
  const top = base - heights[0]! + 14;
  const on = k.go(slap - 0.1, 0.25) * (1 - heal);
  p.group({ x: SPIKES[0]!, y: top - (1 - k.go(slap - 0.1, 0.25)) * 90, turn: -0.35, a: on }, () => {
    p.box(0, 0, 96, 32, { r: 16, fill: 0xe9b48c });
    p.box(0, 0, 32, 32, { r: 3, fill: 0xf6d2b5 });
    for (const [dx, dy] of [[-6, -6], [6, -6], [-6, 6], [6, 6]] as const) p.dot(dx, dy, 2, 0xc48a61);
  });
  burst(p, k, slap + 0.15, SPIKES[0]!, top, { count: 14, color: 0xe9b48c, speed: 180 });

  roots(p, k, base, dive, trace, shared, fix, flat);

  const ax = k.keys([k.time(1), -470], [loud, -350], [ignore, -350], [three, -370], [dive, -370], [root, -70], [flat, -70], [flat + 1.4, -330]);
  const ay = k.keys([dive, base - 14], [root, ROOT.y + 26], [fix + 0.4, ROOT.y + 26], [flat + 1.4, base - 8]);
  const hop = Math.abs(Math.sin(k.t * 6)) * 10 * (k.hit(slap, 1.4) > 0 ? 1 : 0);
  agent(p, k, ax, ay - hop, 34, {
    lookX: k.t > burn - 2 && k.t < dive ? 1 : k.t > ignore - 0.6 && k.t < three ? -1 : 0.8,
    lookY: k.t > dive && k.t < root ? 1 : -0.2,
    mood: k.t > slap && k.t < three - 1 ? "happy" : fire > 0.3 && k.t < dive ? "wide" : heal > 0.4 ? "happy" : "calm",
  });

  // A small thing tries to leave without a word, and is seen.
  const ask = k.say("scope", 51.9);
  p.group({ x: 0, y: -98, scale: k.spring(k.say("Ask", 51.1) - 0.2) }, () => eye(p, k, 0, 0, 44, mix(-0.6, 0.9, k.go(slip - 1.6, 0.8)), 0.6));
  p.text(-330, base - 104, "Fix all of it?", { size: 18, bold: true, a: k.during(ask - 0.4, slip - 1.8) });
  const away = k.go(k.say("silently", 54.4), 1.2);
  p.group({ x: mix(170, 330, away), y: base - 34 - Math.abs(Math.sin(k.t * 7)) * 8 * (away < 1 ? 1 : 0), scale: k.spring(ask + 0.6) }, () => {
    p.shape([0, -20, 21, 16, -21, 16], C.warm);
    p.box(0, 0, 4, 14, { r: 2, fill: C.bg });
    p.dot(0, 11, 2.6, C.bg);
  });
  const caught = k.spring(slip - 0.1, 0.6);
  p.ring(330, base - 34, mix(90, 40, caught), C.ink, 4, Math.min(1, caught));
}

function roots(p: Pen, k: Clock, base: number, dive: number, trace: number, shared: number, fix: number, flat: number): void {
  const seen = k.go(dive, 1.6);
  if (seen <= 0) return;
  const healed = k.go(fix, 0.5);
  SPIKES.forEach((from, i) => {
    const way: number[] = [];
    for (let s = 0; s <= 30; s++) {
      const u = s / 30;
      way.push(mix(from, ROOT.x, smooth(u)) + Math.sin(u * 9 + i * 2) * 15 * (1 - u) * u * 4, mix(base + 10, ROOT.y, u));
    }
    p.line(way, C.line, 8, seen, seen);
    const lit = k.go(trace - 0.6 + i * 0.25, shared - trace + 0.8);
    p.line(way, healed > 0.5 ? C.good : C.bad, 5, 1, lit);
    if (lit > 0 && lit < 1) {
      const at = Math.floor(lit * 30) * 2;
      p.dot(way[at]!, way[at + 1]!, 10, C.ink);
    }
    // The fix goes back up the same way.
    const back = (k.t - fix - 0.2) / Math.max(0.5, flat - fix - 1);
    if (back > 0 && back < 1) {
      const at = Math.floor((1 - back) * 30) * 2;
      p.glow(way[at]!, way[at + 1]!, 60, C.good, 0.8);
      p.dot(way[at]!, way[at + 1]!, 11, C.good);
    }
    // Small roots that lead nowhere.
    for (const n of [8, 15]) {
      const [x, y] = [way[n * 2]!, way[n * 2 + 1]!];
      const side = (n + i) % 2 ? 1 : -1;
      p.line([x, y, x + side * 26, y + 22, x + side * 38, y + 50], C.line, 4, seen, k.go(dive + 0.8, 1));
    }
  });
  const known = k.go(shared - 0.3, 0.5);
  const beat = 1 + Math.sin(k.t * 5) * 0.05;
  const color = healed > 0.5 ? C.good : known > 0.5 ? C.bad : C.dim;
  p.glow(ROOT.x, ROOT.y, 190, color, 0.4 * seen);
  p.group({ x: ROOT.x, y: ROOT.y, scale: seen * beat * mix(0.8, 1.1, known) }, () => {
    p.dot(0, 0, 44, C.panel);
    p.ring(0, 0, 44, color, 6);
    if (healed > 0) check(p, 0, 0, 38, healed, C.good, 8);
    else cross(p, 0, 0, 26, color, 7);
  });
  burst(p, k, fix, ROOT.x, ROOT.y, { count: 28, color: C.good, speed: 330, fall: 0, seconds: 1 });
  p.text(ROOT.x + 128, ROOT.y, "One cause", { size: 20, bold: true, a: known * (1 - k.go(flat - 0.4)) });
}

/** Ch 5.2: a few words turn the agent around. Once a day it looks back at its own day. */
export function dailyRetro(p: Pen, k: Clock): void {
  const treat = k.say("Treat", 17.4);
  const ring = k.go(treat - 0.2, 1);
  if (ring < 1) p.group({ a: 1 - ring }, () => steering(p, k));
  if (ring > 0) p.group({ a: ring }, () => day(p, k, treat));
}

function steering(p: Pen, k: Clock): void {
  const tickets = k.say("tickets", 1.9);
  const loop = k.say("loop", 3.0);
  const voice = k.say("voice", 8.7);
  const much = k.say("much", 11.2);
  const noisy = k.say("noisy", 12.6);
  const cause = k.say("cause", 14.2);
  // Forms, swept off the table.
  for (let i = 0; i < 4; i++) {
    const off = Math.max(0, k.t - loop + 0.5 - i * 0.07);
    p.group({ x: -160 + i * 108 + off * off * 900, y: -20 + (i % 2) * 24 - off * 60, turn: off * (i - 1), a: k.go(tickets - 1.2 + i * 0.18, 0.3) * (1 - smooth((off - 0.4) / 0.4)) }, () => {
      p.box(0, 0, 96, 124, { r: 7, fill: C.ink });
      lines(p, -34, -40, [60, 44, 68, 52, 36], 0xb9bab5, 17, 6);
    });
  }
  const speaks = k.go(k.say("sessions", 4.8) - 0.6, 0.8);
  // The voice: short waves that go to the agent.
  const loudness = 0.25 + 0.75 * Math.max(k.during(voice - 1, voice + 0.8, 0.3), k.during(much - 1.3, much + 0.3, 0.2), k.during(cause - 0.5, cause + 0.5, 0.2));
  for (let i = 0; i < 26; i++) {
    const high = (10 + 78 * Math.abs(Math.sin(k.t * 7 - i * 0.62) * Math.sin(i * 0.9 + k.t * 2))) * loudness;
    p.box(-340 + i * 12.5, -30, 7, high, { r: 3.5, fill: C.ink, a: speaks * smooth((26 - i) / 5) });
  }
  p.group({ x: -404, y: -30, scale: speaks }, () => eye(p, k, 0, 0, 40, 0.9, 0));
  const say = (text: string, from: number, to: number, w: number) => {
    const a = k.during(from, to, 0.25);
    p.group({ x: -190, y: -138, scale: 0.85 + 0.15 * k.spring(from, 0.5), a }, () => {
      p.box(0, 0, w, 52, { r: 26, fill: C.ink });
      p.text(0, 0, text, { size: 20, bold: true, color: C.onPaper });
    });
  };
  say("Way too much", much - 0.8, cause - 1.1, 190);
  say("Root cause", cause - 0.6, cause + 3.2, 170);

  // A noisy screen that gets quiet, then a guess that finds its way.
  const quiet = k.go(noisy + 0.1, 0.7);
  const second = k.go(cause - 1.4, 0.6);
  const screen = speaks * (1 - second);
  p.group({ x: 235, y: -10, a: screen }, () => {
    p.box(0, 0, 340, 250, { r: 14, fill: C.panel, edge: quiet > 0.5 ? C.good : C.line, edgeWidth: 2.5 });
    for (let i = 0; i < 24; i++) {
      const off = quiet * (0.6 + chance(i));
      const buzz = (1 - quiet) * k.go(much - 1.6, 1);
      p.box(-132 + (i % 6) * 53 + k.sway(i, 13) * 3 * buzz, -88 + Math.floor(i / 6) * 58 + off * 90, 44, 44, { r: 8, fill: [C.cool, C.warm, C.good, C.bad][(i * 5) % 4]!, a: (0.35 + 0.4 * buzz) * Math.max(0, 1 - off * 1.4) });
    }
    p.box(0, -14, 250, 130 * quiet, { r: 10, fill: C.raised, a: quiet });
    p.box(0, 86, 130, 32, { r: 16, fill: C.agent, a: quiet });
  });
  p.group({ a: second }, () => {
    const straight = k.go(cause, 0.8);
    const way: number[] = [];
    for (let i = 0; i <= 40; i++) way.push(40 + i * 8.6, -10 + Math.sin(i * 0.5) * 80 * (1 - straight) * Math.sin((i / 40) * Math.PI));
    p.line(way, straight > 0.6 ? C.good : C.bad, 5, 1);
    p.glow(400, -10, 90, C.good, 0.5 * straight);
    p.ring(400, -10, 26, straight > 0.6 ? C.good : C.dim, 5);
    p.dot(400, -10, 9, straight > 0.6 ? C.good : C.dim);
  });
  const run = k.go(cause + 0.5, 1.2);
  agent(p, k, mix(mix(40, 18, second), 340, run), mix(150, 26, second), 36, { a: speaks, lookX: k.hit(much, 1) > 0 ? -0.9 : 0.8, mood: quiet > 0.6 || run > 0.6 ? "happy" : k.hit(cause, 0.7) > 0 ? "wide" : "calm" });
}

/** The day as a ring of 24 hours, with a commit on each. */
function day(p: Pen, k: Clock, treat: number): void {
  const hours = k.say("hours", 23.4);
  const sweep = k.say("sweep", 30.3);
  const spots = k.say("spots", 33.0);
  const drifted = k.say("drifted", 34.8);
  const merged = k.say("merged", 37.8);
  const rescued = k.say("rescued", 39.6);
  const onMain = k.say("main", 41.2);
  const prune = [k.say("flags", 45.0) - 0.3, k.say("queues", 46.1) - 0.3, k.say("repos", 47.1) - 0.3];
  const spins = k.say("spins", 49.6);

  const R = 168;
  const fast = Math.max(0, k.t - spins + 0.4);
  const turn = (k.t - treat) * 0.05 + fast * fast * 0.55;
  const arm = k.keys([sweep - 1.2, 0], [spots + 0.2, 0.7], [drifted, 0.735], [merged, 0.735], [rescued + 0.4, 0.735], [onMain + 0.6, 1]) * Math.PI * 2 - Math.PI / 2;
  p.camera(0, 0, k.keys([treat, 1.12], [sweep, 1.12], [spots, 1.2], [onMain, 1.2], [prune[0]! - 0.6, 1.08]));
  p.glow(0, 0, 330, C.agent, 0.12 + 0.24 * smooth(fast / 1.5));
  p.ring(0, 0, R, C.line, 7);
  p.ring(0, 0, R, C.agent, 7, 1, turn / 6.283, turn / 6.283 + Math.min(1, k.go(hours - 2.4, 2.4) * (0.35 + fast * 0.3)));
  const looking = k.during(sweep - 1.3, prune[0]! - 0.8);
  for (let i = 0; i < 7; i++) {
    const angle = arm - i * 0.045;
    p.shape([0, 0, Math.cos(angle) * (R - 8), Math.sin(angle) * (R - 8), Math.cos(angle - 0.05) * (R - 8), Math.sin(angle - 0.05) * (R - 8)], C.ink, 0.16 * (1 - i / 7) * looking);
  }
  const lost = 17;
  const spin = fast > 0 ? turn : 0;
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2 - Math.PI / 2 + spin;
    const come = k.spring(hours - 1.8 + i * 0.06, 0.5);
    const off = i === lost ? k.go(hours + 1, 2) * (1 - k.go(rescued - 0.2, onMain - rescued)) : 0;
    const far = R + off * 74;
    const [x, y] = [Math.cos(angle) * far, Math.sin(angle) * far];
    const passed = looking > 0 && arm > angle ? 1 : 0;
    const bad = i === lost && k.t > spots && k.t < onMain;
    if (i === lost && off > 0.02) p.line([Math.cos(angle) * R, Math.sin(angle) * R, x, y], C.bad, 3, off * (bad ? 1 : 0.35));
    p.dot(x, y, (i === lost && bad ? 13 : 8.5) * come, bad ? C.bad : passed || k.t > onMain + 0.6 ? C.good : C.soft);
    if (i === lost) {
      if (bad) p.ring(x, y, 24 + Math.sin(k.t * 6) * 3, C.bad, 3.5);
      burst(p, k, onMain, x, y, { count: 24, color: C.good, speed: 260 });
      p.text(x - 34, y, "Drifted", { size: 17, bold: true, color: C.bad, align: "end", a: k.during(drifted - 0.3, onMain - 0.4) });
    }
  }
  // Old branches, cut one after another.
  ["dead flags", "stale queues", "old repos"].forEach((name, i) => {
    const at = prune[i]!;
    const come = k.go(prune[0]! - 1.7 + i * 0.15, 0.6);
    const angle = [-0.5, 0.05, 0.6][i]!;
    const fall = Math.max(0, k.t - at);
    const [sx, sy] = [Math.cos(angle) * (R + 6), Math.sin(angle) * (R + 6)];
    p.group({ x: sx + fall * 30, y: sy + fall * fall * 420, turn: fall * 0.9, a: come * (1 - smooth(fall / 0.9)) }, () => {
      p.line([0, 0, 50, -8, 96 * come, 0], C.dim, 6);
      p.box(164, 0, 136, 40, { r: 9, fill: C.raised, edge: C.bad, edgeWidth: 2 });
      p.text(164, 0, name, { size: 16 });
    });
    p.line([sx + 6, sy - 34, sx + 30, sy + 34], C.ink, 4, k.hit(at, 0.35), 1);
    burst(p, k, at, sx + 14, sy, { count: 12, color: C.soft, speed: 160, seed: i });
  });
  const twice = k.spring(k.say("twice", 50.0), 0.6);
  p.group({ scale: twice }, () => p.number(0, -4, "2×", 84, C.ink, 11));
  agent(p, k, 0, 40, 40, { a: 1 - k.go(k.say("twice", 50.0) - 0.2, 0.2), lookX: looking > 0.5 ? Math.cos(arm) : k.sway(5, 1.4), lookY: looking > 0.5 ? Math.sin(arm) : 0, mood: k.t > onMain && k.t < onMain + 1.6 ? "happy" : "calm" });
}
