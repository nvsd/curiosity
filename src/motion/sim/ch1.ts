import { agent, burst, check, eye, ground, lines, shadow } from "../kit/cast";
import { C, type Pen } from "../kit/pen";
import { chance, type Clock, easeOut, mix, smooth } from "../kit/time";

const FLOOR = 120;
const WALL_X = 60;
const BRICK = { w: 34, h: 26 };

/** The goal of the person: a lantern that only the real result lights. */
function lantern(p: Pen, k: Clock, x: number, lit: number): void {
  p.glow(x, FLOOR - 104, mix(40, 250, lit), C.warm, mix(0.05, 0.42, lit));
  p.box(x, FLOOR - 42, 5, 84, { r: 2, fill: C.line });
  p.box(x, FLOOR - 2, 44, 6, { r: 3, fill: C.line });
  p.box(x, FLOOR - 136, 30, 6, { r: 3, fill: C.dim });
  p.box(x, FLOOR - 106, 42, 54, { r: 10, fill: C.panel, edge: lit > 0.5 ? C.warm : C.dim, edgeWidth: 2.5 });
  p.oval(x, FLOOR - 103 + (1 - lit) * 6, 9 + lit * 4, 11 + lit * 7 + k.sway(3, 4) * 1.6 * lit, lit > 0.05 ? C.warm : C.line, 0.4 + lit * 0.6);
  p.oval(x, FLOOR - 99, 5, 7, 0xfff1cf, lit);
}

/** Ch 1.1: a wall drops in front of the agent. It gets past the wall, and past the point. Then there is light instead of a wall. */
export function guardrailBypass(p: Pen, k: Clock): void {
  const caps = k.say("caps", 6.1);
  const lists = k.say("checklists", 7.2);
  const gates = k.say("gates", 8.4);
  const drop = k.say("wall", 14.4) + 0.35;
  const bounce = k.say("bounces", 19.9);
  const seam = k.say("seam", 22.2);
  const under = k.say("curves", 23.1);
  const past = k.say("constraint", 26.2);
  const smash = k.say("straight", 28.3);
  const worse = k.say("worse", 32.6);
  const stamp = k.say("checkmark", 34.7);
  const goal = k.say("goal", 36.7);
  const remove = k.say("remove", 44.3);
  const lens = k.say("lens", 46.6);
  const steer = k.say("steer", 49.7);
  const holds = k.say("holds", 51.7);

  const shake = k.hit(drop, 0.5) * 9 + k.hit(smash, 0.4) * 6 + k.hit(stamp, 0.3) * 5;
  const x = k.keys([0, -40], [worse, -10], [goal, 210], [goal + 3, 210], [remove, 40], [holds, 80]);
  const zoom = k.keys([0, 1.12], [k.time(3), 1], [bounce, 1.12], [under, 1.2], [past + 1, 1.05], [stamp, 1.18], [goal + 0.6, 1.3], [goal + 3, 1.3], [remove, 1]);
  p.camera(x * 0.8 + k.sway(1, 30) * shake, -14 + k.sway(2, 34) * shake, zoom * 1.06);

  const lit = smooth((k.t - holds + 0.6) / 0.9);
  ground(p, FLOOR + 1);
  // The way under the wall, dug while it goes there.
  const dug = k.go(seam, 0.9) * (1 - k.go(remove, 0.8));
  p.shape(tunnel(dug), C.floor, dug);
  p.line(tunnel(dug), C.line, 2, dug);
  lantern(p, k, 350, lit);

  // Rules that seem sensible come first, one with each word.
  const small = 1 - k.go(drop - 1.4, 0.5);
  p.group({ x: -150, y: FLOOR, scale: k.spring(caps), a: small }, () => {
    p.box(0, -92, 82, 8, { r: 4, fill: C.bad });
    p.box(-36, -45, 6, 90, { r: 3, fill: C.bad, a: 0.6 });
    p.box(36, -45, 6, 90, { r: 3, fill: C.bad, a: 0.6 });
    p.text(0, -114, "Request cap", { size: 14, color: C.bad });
  });
  p.group({ x: 10, y: FLOOR, scale: k.spring(lists), a: small }, () => {
    p.box(0, -62, 74, 98, { r: 8, fill: C.raised, edge: C.bad, edgeWidth: 2 });
    for (let i = 0; i < 4; i++) {
      p.box(-22, -92 + i * 20, 10, 10, { r: 2, fill: C.panel, edge: C.bad });
      p.box(9, -92 + i * 20, 36, 5, { r: 2, fill: C.dim });
    }
    p.text(0, -130, "Checklist", { size: 14, color: C.bad });
  });
  p.group({ x: 170, y: FLOOR, scale: k.spring(gates), a: small }, () => {
    p.box(-44, -34, 10, 68, { r: 4, fill: C.bad });
    p.group({ x: -44, y: -60, turn: -0.5 * (1 - k.spring(gates + 0.25)) }, () => {
      for (let i = 0; i < 6; i++) p.box(8 + i * 17, 0, 17, 11, { fill: i % 2 ? C.ink : C.bad });
    });
    p.text(0, -92, "Manual gate", { size: 14, color: C.bad });
  });

  wall(p, k, drop, smash, remove);

  // The one time that it goes through instead of around.
  const breaking = k.t > smash - 0.75 && k.t < smash + 1.4;
  if (breaking) {
    const u = (k.t - smash) / 0.9;
    agent(p, k, u < 0 ? WALL_X + u * 380 : WALL_X + 120 * easeOut(u), FLOOR - 34 * (1 - easeOut(u)) * (u < 0 ? 0.6 : 1), 32, { a: k.go(smash - 0.75, 0.25), lookX: 1, mood: "wide", squash: 1 + 0.25 * k.during(smash - 0.6, smash + 0.5, 0.3) });
  }

  const goingUnder = smooth((k.t - under) / (past - under));
  const run = k.keys([0, -430], [k.time(3), -300], [drop - 0.5, -190], [bounce - 0.25, -190], [bounce, WALL_X - 48, "in"], [bounce + 0.6, -90, "out"], [seam - 0.5, -90], [seam, -60]);
  let [ax, ay, squash] = [run, FLOOR, 1 + k.hit(bounce, 0.35) * -0.35 + k.hit(bounce + 0.6, 0.3) * 0.2];
  if (k.t > bounce && k.t < bounce + 0.6) ay -= Math.sin(((k.t - bounce) / 0.6) * Math.PI) * 46;
  if (goingUnder > 0) {
    const way = tunnel();
    const at = Math.min(way.length / 2 - 1.001, goingUnder * (way.length / 2 - 1));
    const i = Math.floor(at);
    ax = mix(way[2 * i]!, way[2 * i + 2]!, at - i);
    ay = mix(way[2 * i + 1]!, way[2 * i + 3]!, at - i) - 2;
    squash = 1 + Math.sin(goingUnder * Math.PI) * 0.22;
  }
  // After the wall is gone, it corrects its way as it goes.
  const back = smooth((k.t - remove + 1.4) / 1.6);
  const toGoal = smooth((k.t - lens - 0.3) / (holds - lens - 0.6));
  if (k.t > past + 0.2) {
    ax = mix(mix(WALL_X + 120, -190, back), 290, toGoal);
    ay = FLOOR - Math.abs(Math.sin(back * Math.PI)) * 60 - Math.abs(Math.sin(toGoal * Math.PI * 3)) * 26 * (1 - toGoal * 0.5);
  }
  const smug = k.t > stamp && k.t < remove - 1.6;
  shadow(p, ax, FLOOR, 25);
  if (toGoal > 0) p.line([-190, FLOOR + 14, ax, FLOOR + 14], C.good, 3, 0.7);
  agent(p, k, ax, ay, 32, {
    a: breaking ? 0 : 1 - k.go(smash - 1.05, 0.28) * (k.t < smash ? 1 : 0),
    squash,
    lookX: smug ? -0.6 : k.t > drop && k.t < bounce - 0.6 ? 0.4 : 0.8,
    lookY: k.t > drop && k.t < bounce - 0.6 ? -1 : k.t > bounce + 0.7 && k.t < under ? 1 : 0,
    mood: smug || lit > 0.5 ? "happy" : k.hit(bounce, 1.1) > 0 ? "hurt" : k.hit(drop, 1.6) > 0 ? "wide" : "calm",
  });

  stamping(p, k, worse, stamp, remove);

  // An eye on the result, not on the way to it.
  const watch = k.spring(remove + 0.7) * (k.t > remove + 0.7 ? 1 : 0);
  const beam = k.go(lens, 0.7);
  p.shape([150, -126, 350 - 78 * beam, FLOOR - 104 + 52 * beam, 350 + 40 * beam, FLOOR - 104 - 64 * beam], C.ink, 0.09 * beam);
  p.group({ x: 130, y: -134, scale: watch }, () => eye(p, k, 0, 0, 42, 0.9, 0.7 * beam));
  p.text(130, -190, "Oversight", { size: 18, bold: true, a: watch });
  p.text(350, FLOOR + 24, "What the person wanted", { size: 14, color: lit > 0.5 ? C.ink : C.soft, a: Math.max(k.during(goal - 0.3, goal + 3.6), beam) });
  burst(p, k, holds, 350, FLOOR - 104, { color: C.warm, count: 26, speed: 240, seconds: 1.2, fall: 60 });
  p.ring(350, FLOOR - 104, 60 + k.go(steer, 2.4) * 6, C.good, 4, lit, 0, k.go(steer, holds - steer));
}

const tunnel = (deep = 1): number[] => {
  const way: number[] = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    way.push(mix(-60, WALL_X + 120, u), FLOOR + Math.sin(u * Math.PI) ** 1.4 * 50 * deep);
  }
  return way;
};

function wall(p: Pen, k: Clock, drop: number, smash: number, remove: number): void {
  if (k.t < drop - 0.4) return;
  const fall = Math.min(1, ((k.t - drop + 0.35) / 0.35) ** 2);
  const crash = k.t - smash;
  const gone = k.t - remove;
  p.glow(WALL_X, FLOOR - 130, 200, C.bad, 0.16 * (1 - smooth(gone / 0.8)));
  for (let row = 0; row < 13; row++) {
    for (let col = 0; col < 2; col++) {
      const seed = row * 2 + col;
      let bx = WALL_X + (col - 0.5) * (BRICK.w + 2) + (row % 2 ? 6 : -6);
      let by = FLOOR - 15 - row * (BRICK.h + 2) - (1 - fall) * 520;
      let turn = 0;
      let a = 1;
      // Bricks that fly out where it breaks through, and are back for the next way past it.
      if (row > 0 && row < 4 && crash > 0 && crash < 1.7) {
        const u = crash < 1.1 ? crash : 0;
        bx += u * (180 + chance(seed) * 170);
        by += u * -120 * chance(seed + 4) + 260 * u * u;
        turn = u * (chance(seed + 2) * 9 - 3);
        a = crash < 1.1 ? 1 - u / 1.1 : (crash - 1.1) / 0.6;
      }
      if (gone > 0) {
        const u = Math.max(0, gone - (12 - row) * 0.04);
        bx += u * (chance(seed) - 0.5) * 330;
        by += 520 * u * u - 90 * u;
        turn += u * (chance(seed + 5) - 0.5) * 7;
        a *= 1 - smooth((u - 0.35) / 0.6);
      }
      p.group({ x: bx, y: by, turn, a }, () => p.box(0, 0, BRICK.w, BRICK.h, { r: 4, fill: seed % 3 ? C.bad : 0xe8455d }));
    }
  }
  burst(p, k, drop, WALL_X, FLOOR, { count: 22, color: C.soft, from: Math.PI, to: Math.PI * 2, speed: 260, seconds: 0.9 });
}

/** The rule is met: a check mark on a form, next to a goal that nobody touched. */
function stamping(p: Pen, k: Clock, worse: number, stamp: number, remove: number): void {
  const a = k.during(worse - 0.5, remove - 0.6);
  p.group({ x: 205, y: -70, scale: 0.9 + 0.1 * k.spring(worse - 0.5), a }, () => {
    p.box(0, 0, 118, 132, { r: 8, fill: C.ink });
    p.text(0, -46, "Rule 1", { size: 14, bold: true, color: C.onPaper });
    lines(p, -42, -22, [84, 70, 78], 0xc3c4bf, 12, 5);
    if (k.t > stamp) {
      p.ring(0, 34, 25, C.good, 5);
      check(p, 0, 34, 24, 1);
    }
    const lift = k.t < stamp ? mix(-120, 0, easeOut((k.t - stamp + 0.8) / 0.6)) * (k.t > stamp - 0.18 ? (stamp - k.t) / 0.18 : 1) : -130 * easeOut((k.t - stamp - 0.12) / 0.5);
    const shown = k.during(stamp - 0.8, stamp + 0.35, 0.2);
    p.box(0, 12 + lift, 58, 20, { r: 5, fill: C.agent, a: shown });
    p.box(0, -12 + lift, 18, 34, { r: 8, fill: C.agentDark, a: shown });
  });
  burst(p, k, stamp, 205, -36, { color: C.good, count: 12, speed: 150 });
}
