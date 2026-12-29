import { agent, appWindow, burst, check, eye, lines, pointer } from "../kit/cast";
import { C, type Pen } from "../kit/pen";
import { commits, gear, shredded } from "../kit/props";
import { type Clock, easeIn, mix, smooth } from "../kit/time";

/** A job on its way: a gear, a bug, a gauge or a layout. */
function job(p: Pen, k: Clock, kind: number, x: number, y: number, a = 1, scale = 1): void {
  p.group({ x, y, a, scale }, () => {
    if (kind === 0) gear(p, 0, 0, 25, k.t, C.cool);
    else if (kind === 1) {
      for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) p.line([s * 12, i * 9, s * 25, i * 13], C.good, 3.5);
      p.oval(0, 2, 15, 20, C.good);
      p.dot(0, -18, 8, C.good);
      p.line([0, -10, 0, 20], C.bg, 2);
    } else if (kind === 2) {
      p.ring(0, 6, 23, C.warm, 6, 1, -0.3, 0.3);
      p.line([0, 6, Math.cos(-1.2 + k.sway(3, 4) * 0.5) * 19, 6 + Math.sin(-1.2 + k.sway(3, 4) * 0.5) * 19], C.warm, 4.5);
    } else {
      p.box(0, 0, 50, 40, { r: 7, fill: 0xd77bff });
      p.box(-14, 4, 13, 22, { r: 3, fill: C.bg, a: 0.55 });
      p.box(10, 4, 24, 22, { r: 3, fill: C.bg, a: 0.3 });
    }
  });
}

const SPLIT_X = -170;
const LANE = 104;

/** Ch 3.1: one pipe turns all jobs into the same gray thing. With two lanes, each model gets the jobs it's best at. */
export function modelRouter(p: Pen, k: Clock): void {
  const systems = k.say("systems", 9.8);
  const shoved = k.say("shoved", 14.0);
  const slop = k.say("slop", 22.0);
  const tools = k.say("OpenCode", 24.6);
  const jobs = k.say("jobs", 27.1);
  const send = k.say("heavy", 30.6);
  const squeeze = k.say("squeezing", 33.3);
  const taste = k.say("route", 41.5);
  const split = k.say("split", 48.0);
  const now = k.say("watching", 50.6);

  const single = 1 - k.go(tools - 1, 0.9);
  const lanes = k.go(tools - 0.4, 1.2);
  const dock = k.go(split - 0.7, 1.5);
  p.camera(0, 0, k.keys([0, 1.15], [systems, 1], [split, 1], [now, 1.16]));

  if (single > 0.01) {
    p.group({ a: single }, () => {
      const slow = k.go(k.say("slows", 16.9), 1);
      const strain = k.go(shoved, 0.8) * (0.6 + 0.4 * Math.sin(k.t * 9));
      // The jobs wait, go through, and come out all the same.
      for (let i = 0; i < 12; i++) {
        const speed = 118;
        const x = -470 + (k.t - systems + 8.4) * speed * mix(1, 0.62, slow) - i * 118 + slow * (k.t > 0 ? (k.say("slows", 16.9) - systems + 8.4) * speed * 0.38 : 0);
        if (x < -520 || x > 520) continue;
        const inside = Math.abs(x) < 118;
        if (x < 0 && !inside) job(p, k, i % 4, x, Math.sin(k.t * 3 + i) * 5, 1, 1.15);
        else if (!inside) {
          p.group({ x, y: 0 }, () => {
            p.box(0, 0, 54, 42, { r: 14, fill: C.dim });
            lines(p, -15, -5, [30, 20], C.soft, 11, 4);
          });
        }
      }
      p.box(0, 0, 236, 92 + strain * 7, { r: 18, fill: C.panel, edge: slow > 0.5 ? C.bad : C.dim, edgeWidth: 4 });
      for (const s of [-1, 1]) p.box(s * 118, 0, 18, 116 + strain * 8, { r: 6, fill: C.dim });
      p.group({ y: 28 }, () => agent(p, k, 0, 0, 29, { mood: k.t > shoved ? "tired" : "calm", squash: 1 + strain * 0.14, plain: true, color: mixSlop(k, slop) }));
      p.text(0, 100, "One model for everything", { size: 17, bold: true, a: k.go(k.time(1), 0.6) * (1 - k.go(slop - 1.4)) });
      p.text(300, 74, "Generic slop", { size: 18, bold: true, color: C.soft, a: k.go(slop - 0.5) });
    });
  }
  if (lanes <= 0) return;

  const way = (side: number) => {
    const points = [-520, 0, SPLIT_X, 0];
    for (let i = 1; i <= 10; i++) points.push(SPLIT_X + i * 11, side * LANE * smooth(i / 10));
    points.push(260, side * LANE);
    return points;
  };
  const apart = 1 - dock;
  p.line(way(-1), C.cool, 5, 0.6 * apart, lanes);
  p.line(way(1), C.agent, 5, 0.6 * apart, lanes);
  // Each job turns off to the lane where it belongs.
  for (let i = 0; i < 26; i++) {
    const x = -520 + (k.t - tools - 0.6 - i * 0.92) * 190;
    if (x < -520 || x > 250) continue;
    const kind = [0, 3, 1, 3, 2, 3][i % 6]!;
    const side = kind === 3 ? 1 : -1;
    job(p, k, kind, x, side * LANE * smooth((x - SPLIT_X) / 110), Math.min(1, (250 - x) / 60) * apart, 0.9);
  }
  const spin = k.keys([send, 0.6], [squeeze + 1.5, 5]);
  const power = k.go(squeeze, 1.4);
  const [gx, gy] = [mix(300, 0, dock), mix(-LANE, 128, dock)];
  p.glow(gx, gy, mix(120, 230, power), C.cool, 0.28 + 0.1 * Math.sin(k.t * 8) * power);
  p.group({ x: gx, y: gy, scale: k.spring(tools + 0.2) }, () => {
    for (const s of [-1, 1]) gear(p, s * mix(58, 92, dock), 18, 30, -k.t * spin * 1.4 * 0.8, C.raised);
    gear(p, 0, 0, 54, k.t * spin * 0.6, 0x2c5f9e, 11);
    agent(p, k, 0, 27, 27, { color: C.cool, plain: true, seed: 5, lookX: k.t < split ? -0.7 : 0, lookY: dock * -1, mood: k.t > squeeze && k.t < taste ? "happy" : "calm" });
  });
  p.text(300, -LANE + 84, "Gemini: engine", { size: 17, bold: true, color: C.cool, a: k.go(jobs) * apart });

  const [sx, sy] = [mix(306, 0, dock), mix(LANE - 8, -56, dock)];
  const built = (n: number) => k.spring(taste + n * 0.55, 0.7);
  p.group({ x: sx, y: sy, scale: k.spring(tools + 0.4) * mix(0.62, 1.12, dock) }, () => {
    appWindow(p, 0, 0, 250, 170, () => {
      p.box(0, 0, 220 * Math.max(0.05, built(0)), 118, { r: 8, fill: C.floor, a: built(0) });
      p.glow(0, -6, 90, C.agent, 0.3 * built(2));
      p.group({ y: 24, scale: built(2) }, () => agent(p, k, 0, 0, 24, { mood: "happy", plain: true }));
      p.group({ x: 0, y: 44, scale: built(3) }, () => lines(p, -52, 0, [104], C.ink, 10, 6));
      p.box(0, 57, 220 * k.go(split, now - split + 1.4), 3, { fill: C.agent, a: dock });
    }, { edge: dock > 0.5 ? C.ink : C.agent });
  });
  agent(p, k, mix(196, -190, dock), mix(LANE + 28, 26, dock), 22, { a: k.go(tools + 0.4), lookX: 0.8, mood: k.t > taste ? "happy" : "calm" });
  p.text(300, LANE + 66, "Claude: design", { size: 17, bold: true, color: C.agent, a: k.go(jobs + 0.4) * apart });
  // The engine goes under the interface.
  p.box(0, 48, 16, 46 * dock, { r: 4, fill: C.dim, a: k.go(split + 0.8, 0.3) });
  burst(p, k, split + 0.8, 0, 50, { color: C.warm, count: 24, speed: 260 });
}

/** The model itself goes gray too. */
function mixSlop(k: Clock, at: number): number {
  return k.t > at ? C.dim : C.agent;
}

const FRAME = { w: 520, h: 330 };

/** Ch 3.2: rules make a cage. A list of features makes a drawing, then something to react to. */
export function mockupMorph(p: Pen, k: Clock): void {
  const pixel = k.say("pixel", 5.6);
  const border = k.say("border", 10.9);
  const font = k.say("font", 11.5);
  const margin = k.say("margin", 12.4);
  const cage = k.say("cage", 15.9);
  const strip = k.say("strip", 17.5);
  const list = k.say("list", 20.2);
  const wire = k.say("wireframe", 27.8);
  const live = k.say("live", 29.5);
  const react = k.say("react", 32.7);
  const tuck = k.say("tucking", 37.3);
  const fills = k.say("fills", 39.2);
  const ships = k.say("ships", 42.7);
  const deleted = k.say("deleted", 45.0);

  const free = k.t - strip;
  const shake = k.hit(cage, 0.4) * 7;
  p.camera(k.sway(1, 30) * shake, k.sway(2, 32) * shake, k.keys([0, 1.1], [pixel, 1], [cage, 1.15], [strip + 1, 1]));

  // Rules, which end up as the bars of a cage.
  if (free < 1.3) {
    const rules = [
      { at: k.time(1.8), text: "border: 1px", x: -250, y: -150 },
      { at: pixel - 0.6, text: "gap: 24px", x: 240, y: -160 },
      { at: pixel + 0.7, text: "radius: 8px", x: -290, y: -30 },
      { at: border, text: "border: #333", x: 285, y: -46 },
      { at: font, text: "font: 13px", x: -245, y: 92 },
      { at: margin, text: "margin: 16px", x: 250, y: 84 },
    ];
    rules.forEach((rule) => {
      const come = k.spring(rule.at, 0.6);
      const near = k.go(cage - 1.2, 0.9);
      const away = Math.max(0, free);
      p.group({ x: rule.x * mix(1, 0.66, near) + rule.x * away * 0.9, y: rule.y * mix(1, 0.86, near) - away * 90 + away * away * 520, scale: come, a: 1 - smooth(away / 1.1) }, () => {
        p.box(0, 0, 138, 38, { r: 7, fill: C.raised, edge: C.bad, edgeWidth: 2 });
        p.text(0, 0, rule.text, { size: 15, mono: true });
      });
      p.line([rule.x * 0.6, rule.y * 0.7, rule.x * 0.24, rule.y * 0.3 + 10], C.bad, 2, come * 0.5 * (1 - near) * (free > 0 ? 0 : 1));
    });
  }

  const drawn = k.go(wire - 0.5, 1.6);
  const color = k.go(live, 1);
  const big = k.go(fills - 0.5, 1.1);
  const small = k.go(ships - 0.3, 1);

  // What people can do, and nothing about how it looks.
  const listed = k.during(list - 1, wire - 0.4, 0.6);
  p.group({ x: 90, y: 0, a: listed }, () => {
    p.box(0, 0, 330, 224, { r: 14, fill: C.ink });
    p.text(-140, -84, "What people can do", { size: 18, bold: true, align: "start", color: C.onPaper });
    ["Watch a lesson", "Pause and ask why", "Loading, empty, error"].forEach((name, i) => {
      const at = [k.say("user", 21.2), k.say("do", 21.6), k.say("states", 22.3)][i]!;
      check(p, -128, -38 + i * 38, 16, k.go(at, 0.4), 0x159a68, 3.6);
      p.text(-106, -38 + i * 38, name, { size: 16, align: "start", color: 0x33363d, a: k.go(at, 0.3) });
    });
    p.text(-140, 86, "How it looks: up to you", { size: 15, align: "start", bold: true, color: C.agentDark, a: k.go(k.say("zero", 24.0)) });
  });

  // The drawing becomes a mockup, and then it's the lesson and nothing else.
  p.group({ x: 0, y: mix(0, 104, small), scale: mix(1, 0.14, small), a: drawn > 0 ? 1 : 0 }, () => {
    const { w, h } = FRAME;
    p.box(0, 0, w, h, { r: 14, fill: C.panel, a: color });
    p.line([-w / 2, -h / 2, w / 2, -h / 2, w / 2, h / 2, -w / 2, h / 2, -w / 2, -h / 2], C.ink, 3, 1, drawn);
    const gone = k.go(tuck, 0.9);
    const part = (n: number) => k.go(wire + n * 0.18, 0.6);
    p.group({ x: -190 - gone * 60, a: 1 - gone }, () => {
      p.box(0, 0, 104, 290, { r: 8, fill: C.raised, a: color });
      p.line([-52, -145, 52, -145, 52, 145, -52, 145, -52, -145], C.soft, 2, 1 - color, part(1));
      lines(p, -36, -112, [64, 50, 70, 44, 58], C.dim, 24, 8, part(2));
    });
    p.group({ y: -132 - gone * 40, x: 60, a: 1 - gone }, () => {
      p.box(0, 0, 360, 30, { r: 7, fill: C.raised, a: color });
      p.line([-180, -15, 180, -15, 180, 15, -180, 15, -180, -15], C.soft, 2, 1 - color, part(3));
    });
    const [sw, sh, sx, sy] = [mix(360, w - 8, big), mix(218, h - 8, big), mix(60, 0, big), mix(4, 0, big)];
    p.box(sx, sy, sw, sh, { r: 10, fill: 0x120d10, to: 0x4a1c14, a: color });
    p.line([sx - sw / 2, sy - sh / 2, sx + sw / 2, sy - sh / 2, sx + sw / 2, sy + sh / 2, sx - sw / 2, sy + sh / 2, sx - sw / 2, sy - sh / 2], C.soft, 2, 1 - color, part(4));
    p.line([sx - sw / 2, sy - sh / 2, sx + sw / 2, sy + sh / 2], C.soft, 1.5, 0.5 * (1 - color), part(5));
    p.line([sx + sw / 2, sy - sh / 2, sx - sw / 2, sy + sh / 2], C.soft, 1.5, 0.5 * (1 - color), part(5));
    const orbit = mix(48, 92, big);
    for (let i = 0; i < 3; i++) p.dot(sx + Math.cos(k.t * 1.6 + i * 2.1) * orbit * 1.5, sy + Math.sin(k.t * 1.6 + i * 2.1) * orbit * 0.7, mix(7, 11, big), [C.cool, C.warm, C.good][i]!, color);
    agent(p, k, sx, sy + mix(26, 44, big), mix(26, 44, big), { a: color, mood: big > 0.5 ? "happy" : "calm" });
    p.group({ x: 96, y: 142, a: 1 - gone }, () => p.box(0, 0, 288, 16, { r: 8, fill: color > 0.5 ? C.agent : C.panel, edge: C.soft, a: part(6) }));
  });

  // Someone sees it, and says what they see.
  const seen = k.during(react - 1, ships - 0.6);
  p.group({ x: 392, y: -84, scale: k.spring(react - 1), a: seen }, () => eye(p, k, 0, 0, 46, -0.9, 0.4));
  const say = k.go(k.say("see", 36.0) - 1, 0.4) * (1 - k.go(ships - 0.8));
  p.box(395, 4, 148, 50, { r: 14, fill: C.ink, a: say });
  p.text(395, 4, "Hide all this", { size: 16, bold: true, color: C.onPaper, a: say });
  pointer(p, mix(330, -170, k.go(react + 0.6, 1.6)), mix(30, -70, k.go(react + 0.6, 1.6)), (k.t - tuck + 0.1) / 0.6, 1.2, k.during(react + 0.4, fills));

  // Before there's a list, the designer is alone with an empty page.
  const [ax, ay, ar] = [k.keys([strip + 0.4, 0], [list - 0.6, -190], [wire - 0.7, -190], [wire + 0.4, -386]), k.keys([strip + 0.4, 78], [list - 0.6, 92], [wire, 92], [wire + 0.8, 160]), 48];
  const jump = free > 0 && free < 0.8 ? Math.sin((free / 0.8) * Math.PI) * 70 : 0;
  agent(p, k, ax, ay - jump, mix(ar, 32, k.go(wire - 0.5)), { a: 1 - small, mood: k.t > cage && free < 0 ? "tired" : free > 0 && free < 2.4 ? "happy" : "calm", squash: 1 - 0.16 * k.go(cage - 0.9, 0.6) * (free < 0 ? 1 : 0), lookX: k.t > list ? 0.9 : k.sway(4, 1.5), lookY: k.t > list ? -0.2 : -0.3 });

  // The cage closes in front of the designer.
  if (free < 1.3) {
    for (let i = 0; i < 7; i++) {
      const fall = easeIn((k.t - cage + 0.75 - i * 0.05) / 0.45);
      const away = Math.max(0, free - 0.06 * i);
      p.group({ x: (i - 3) * 27 + (i - 3) * away * 90, y: 12 - (1 - fall) * 420 + away * away * 640 - away * 160, turn: away * (i - 3) * 0.8, a: k.t > cage - 0.8 ? 1 - smooth(away / 1.1) : 0 }, () => p.box(0, 0, 7, 170, { r: 3, fill: C.soft }));
    }
  }

  // The real thing goes into the commit that takes the mockup away.
  commits(p, 104, k.go(ships - 0.6, 0.9), k.go(ships - 0.6, 0.4));
  p.ring(0, 104, 58, C.good, 5, 1, 0, k.go(ships + 0.6, 0.7));
  const file = k.spring(k.say("temporary", 43.6), 0.6);
  p.group({ x: 0, y: -92, scale: file }, () => {
    const torn = Math.max(0, (k.t - deleted) / 1.1);
    if (torn < 1) shredded(p, k, 0, 0, 120, 140, torn, C.ink);
    p.text(0, 0, "mockup.html", { size: 15, mono: true, color: C.onPaper, a: 1 - k.go(deleted, 0.15) });
  });
  burst(p, k, deleted, 0, -60, { count: 18, speed: 160, color: C.soft });
}
