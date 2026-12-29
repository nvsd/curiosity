import { agent, appWindow, check, eye } from "../kit/cast";
import { C, type Pen } from "../kit/pen";
import { type Clock, mix, smooth } from "../kit/time";
import { match } from "./match";

/** Ch 6.2: FG-Coach. The replay is good, one person checks each clip by hand, and then a harness runs all of them. */
export function fgCoachLoop(p: Pen, k: Clock): void {
  const replay = k.say("replay", 8.0);
  const generic = k.say("generic", 16.0);
  const drop = k.say("Impeccable", 18.4);
  const minutes = k.say("minutes", 23.4);
  const unlock = k.say("unlock", 26.8);
  const now = k.say("Right", 30.2);
  const trickle = k.say("trickles", 33.3);
  const wait = k.say("wait", 38.4);
  const replace = k.say("Replace", 39.4);

  const queue = k.go(now - 1.2, 1);
  const lanes = k.go(replace - 0.1, 1);
  const one = 1 - queue;
  if (one > 0.01) p.group({ a: one }, () => {
    const clean = k.go(drop + 0.6, minutes - drop - 1);
    const focus = k.go(replay - 0.4, 1) * (1 - k.go(generic - 1.6, 0.8));
    const off = k.go(unlock - 1.2, 1.2);
    p.camera(0, mix(0, 24, focus), mix(1.02, 1.2, focus) * mix(1, 0.92, off));
    appWindow(p, 0, 0, 560, 380, () => {
      p.group({ y: -42 }, () => match(p, k, 0, 530, 240, clean));
      timeline(p, k, 118, 500, focus, clean);
    }, { edge: clean > 0.9 ? C.agent : C.line, a: k.go(k.time(0.4), 0.8) });
    p.text(-262, -206, "FG-Coach", { size: 20, bold: true, align: "start", a: k.go(k.time(1.4)) * (1 - focus) });
    // Two skills clean up the style, like a light that goes across.
    ["Impeccable", "web-design-guidelines"].forEach((name, i) => {
      const at = [drop, k.say("web-design-guidelines", 20.0)][i]!;
      const u = k.go(at - 0.3, 0.6);
      p.box([-390, 394][i]!, -40, [150, 184][i]!, 48, { r: 12, fill: C.agent, a: u * k.during(at - 0.3, unlock - 1.4) });
      p.text([-390, 394][i]!, -40, name, { size: 16, bold: true, a: k.during(at - 0.3, unlock - 1.4) });
    });
    const wipe = (k.t - drop - 0.7) / Math.max(0.5, minutes - drop - 1.2);
    if (wipe > 0 && wipe < 1) p.box(mix(-270, 270, wipe), 0, 70, 372, { fill: C.ink, toAlpha: 0, angle: 270, a: 0.34 });
    // The loop is what matters.
    p.glow(0, 0, 330, C.agent, 0.4 * k.during(unlock - 0.4, now - 1));
    p.ring(0, 0, 236, C.agent, 9, off, k.t * 0.35, k.t * 0.35 + 0.84 * off);
  });
  if (queue > 0 && lanes < 1) p.group({ a: queue * (1 - lanes) }, () => gatekeeper(p, k, now, trickle, wait));
  if (lanes > 0) p.group({ a: lanes }, () => harness(p, k, replace));
}

function timeline(p: Pen, k: Clock, y: number, w: number, focus: number, clean: number): void {
  const u = (k.t * 0.09) % 1;
  p.box(0, y, w, 34, { r: 8, fill: C.floor, edge: focus > 0.5 ? C.agent : C.line, edgeWidth: 1.5 + focus });
  for (let i = 0; i < 44; i++) p.box(-w / 2 + 14 + i * ((w - 28) / 43), y, 4, 6 + 18 * Math.abs(Math.sin(i * 1.7) * Math.sin(i * 0.43 + 1)), { r: 2, fill: i / 44 < u ? (clean > 0.5 || focus > 0.5 ? C.agent : C.soft) : C.line });
  p.box(-w / 2 + 14 + u * (w - 28), y, 4, 46, { r: 2, fill: C.ink });
  for (const at of [0.22, 0.51, 0.77]) p.dot(-w / 2 + 14 + at * (w - 28), y - 25, 6, C.warm, Math.max(focus, clean));
}

/** Everything goes through one person, eight seconds at a time. */
function gatekeeper(p: Pen, k: Clock, now: number, trickle: number, wait: number): void {
  const real = k.say("real", 37.7);
  const pass = smooth((k.t - trickle + 0.6) / 2.6);
  const crowd = k.go(real - 0.8, 1);
  for (let i = 5; i >= 0; i--) {
    const come = k.go(now + 0.2 + i * 0.12, 0.6);
    const push = k.sway(i, 4) * 5 * crowd;
    p.group({ x: -170 - i * 56 + push, y: 20 - i * 9 * crowd + (i % 2) * 22 * crowd, scale: 0.86 - i * 0.05, a: come * (1 - i * 0.11) }, () => {
      p.box(0, 0, 176, 116, { r: 10, fill: C.ink });
      match(p, k, i + 1, 166, 106, 0);
    });
  }
  p.box(-42, 20, 12, 260, { r: 5, fill: C.bad, a: k.go(now) });
  p.box(-42, 20, 14, 96, { r: 5, fill: C.bg, a: k.go(trickle - 1.4) });
  p.group({ x: mix(-150, 330, pass), y: 20, scale: 0.62, a: k.go(trickle - 1.2) * (1 - smooth((k.t - real + 0.4) / 0.6)) }, () => {
    p.box(0, 0, 176, 116, { r: 10, fill: C.warm });
    match(p, k, 0, 166, 106, 1);
  });
  p.group({ x: 110, y: -110, scale: k.spring(now + 0.5) }, () => eye(p, k, 0, 0, 54, mix(-0.9, 0.9, pass), 0.7, k.t > wait - 0.6 ? 0.45 : 1));
  p.text(110, -186, "Only you", { size: 20, bold: true, a: k.go(k.say("solo", 34.8) - 0.4) });
  const eight = k.during(k.say("eight-second", 32.2) - 0.2, k.say("four-out-of-five", 35.2) - 0.4);
  p.number(330, 0, "8s", 88, C.ink, 11, eight);
  const rated = k.go(k.say("four-out-of-five", 35.2) - 0.1, 0.3);
  for (let i = 0; i < 5; i++) {
    const on = k.go(k.say("four-out-of-five", 35.2) + i * 0.13, 0.2);
    star(p, 226 + i * 50, 118, 19 * (0.7 + 0.3 * on), i < 4 && on > 0.5 ? C.warm : C.line, rated);
  }
}

function star(p: Pen, x: number, y: number, r: number, color: number, a: number): void {
  const points: number[] = [];
  for (let i = 0; i < 10; i++) points.push(x + Math.cos((i / 5) * Math.PI - Math.PI / 2) * r * (i % 2 ? 0.45 : 1), y + Math.sin((i / 5) * Math.PI - Math.PI / 2) * r * (i % 2 ? 0.45 : 1));
  p.shape(points, color, a);
}

/** Four matches at a time, each with what to coach, and then a line of results for a person. */
function harness(p: Pen, k: Clock, replace: number): void {
  const runs = k.say("runs", 43.3);
  const captures = k.say("captures", 44.9);
  const linesUp = k.say("lines", 47.9);
  const fast = k.say("fast", 49.8);
  const up = k.go(linesUp - 0.2, 1.2);
  p.camera(0, 0, k.keys([replace, 1.1], [runs, 1], [fast, 1], [fast + 2, 1.05]));
  p.glow(0, 0, 480, C.agent, 0.14);
  for (let i = 0; i < 4; i++) {
    const [gx, gy] = [(i % 2 ? 1 : -1) * 178, (i < 2 ? -1 : 1) * 88 - 10];
    const come = k.spring(replace + 0.7 + i * 0.28);
    const at = captures + i * 0.42;
    const done = k.go(linesUp + i * 0.22, 0.5);
    p.group({ x: mix(gx, -345 + i * 230, up), y: mix(gy, 88, up), scale: come * mix(1, 0.72, up) }, () => {
      p.box(0, 0, 306, 158, { r: 12, fill: done > 0.5 ? C.good : C.raised });
      p.group({ y: -9 }, () => match(p, k, i * 2 + 1, 298, 132, 1));
      p.box(0, 68, 290, 9, { r: 4, fill: C.line });
      const u = Math.min(1, Math.max(0, (k.t - runs + 1) / 5.4));
      p.box(-145 + 145 * u, 68, 290 * u, 9, { r: 4, fill: C.agent });
      const card = k.spring(at, 0.6);
      p.group({ x: 62 - i * 14, y: 28, scale: card }, () => {
        p.box(0, 0, 152, 44, { r: 9, fill: C.ink });
        p.text(0, 0, ["Punish that", "Block low", "Too early", "Good spacing"][i]!, { size: 16, bold: true, color: C.onPaper });
      });
      if (card > 0) p.dot(62 - i * 14, 68, 8, C.warm);
      check(p, 118, -48, 34, done, C.good, 9);
    });
  }
  const steer = 1 - up;
  agent(p, k, mix(0, 0, up), mix(24, -400, k.go(linesUp - 0.2, 0.7)), 34, { a: steer * k.go(replace + 0.5), lookX: Math.sin(k.t * 3), lookY: Math.cos(k.t * 3), mood: "happy" });
  p.group({ x: k.keys([fast - 0.8, -345], [fast + 1.6, 345]), y: -82, scale: k.spring(linesUp + 0.6) }, () => {
    eye(p, k, 0, 0, 56, 0, 0.9);
    p.shape([-24, 40, 24, 40, 74, 112, -74, 112], C.ink, 0.12);
  });
}
