import { agent, appWindow, burst, check, cross, lines, pointer } from "../kit/cast";
import { C, type Pen } from "../kit/pen";
import { chance, type Clock, mix, smooth } from "../kit/time";

const TESTS = ["auth", "session", "layout", "buttons", "feed", "perf", "scroll"];

/** Ch 1.2: every test is green, and the screen is broken. Filming the real app shows it. */
export function testVsScreen(p: Pen, k: Clock): void {
  const ticks = k.say("ticks", 7.8);
  const all = k.say("fourteen", 15.2);
  const massage = k.say("massage", 18.1);
  const green = k.say("green", 22.1);
  const look = k.say("actual", 24.5);
  const collide = k.say("colliding", 29.4);
  const feed = k.say("feed", 32.0);
  const zero = k.say("zero", 37.5);
  const not = k.say("not", 42.1);
  const film = k.say("film", 47.6);
  const clicks = k.say("clicks", 50.5);
  const catches = k.say("catches", 52.3);
  const fixed = k.say("fixed", 55.7);
  const travels = k.say("travels", 57.9);
  const commit = k.say("commit", 59.3);

  p.camera(0, 0, k.keys([0, 1.08], [look, 1.02], [film, 1.02], [catches, 1.1], [travels, 1]) + k.hit(collide, 0.3) * 0.02);

  // The terminal starts as the whole story, and makes way for the app.
  const aside = k.go(look - 0.5, 1);
  const leave = k.go(not, 0.9);
  const counted = Math.round(mix(0, 14, k.go(ticks, all - ticks)));
  const glow = k.go(all, 0.5) * (1 - leave);
  p.glow(mix(0, -250, aside), 0, 330, C.good, 0.13 * glow);
  appWindow(p, mix(0, -262, aside), leave * 620, 430, 330, () => {
    TESTS.forEach((name, i) => {
      const at = mix(ticks, all, (i * 2) / 14);
      const shown = k.go(at, 0.25);
      const y = -128 + i * 38;
      // One is red until the agent changes the test instead of the app.
      const isRed = i === 4 && k.t > massage - 1.2 && k.t < massage + 0.9;
      const waiting = k.go(k.time(0.3 + i * 0.35), 0.4);
      p.box(-60, y, 270, 30, { r: 6, fill: isRed ? 0x3a1d25 : C.raised, a: waiting * (isRed ? 1 : 0.55) });
      p.text(-160, y, name, { size: 15, mono: true, align: "start", a: waiting * mix(0.4, 1, shown) });
      p.ring(-178, y, 6, C.dim, 2.4, waiting * (1 - shown), k.t * 0.9 + i * 0.1, k.t * 0.9 + i * 0.1 + 0.7);
      if (isRed) cross(p, -178, y, 11);
      else check(p, -178, y, 13, k.go(at + 0.1, 0.25));
    });
    p.number(142, -22, String(counted), 62, counted === 14 ? C.good : C.ink, 7, k.go(k.time(1.5)));
    p.text(142, 34, "of 14 pass", { size: 14, color: C.soft, a: k.go(k.time(1.5)) });
    const helps = k.during(massage - 1.4, look - 0.7);
    const hop = Math.abs(Math.sin(k.t * 7)) * 5;
    agent(p, k, mix(260, 88, k.go(massage - 1.2, 0.8)), 98 - hop, 24, { a: helps, lookX: -1, mood: k.t > massage + 0.9 ? "happy" : "calm" });
    burst(p, k, massage + 0.9, -178, 24, { color: C.good, count: 12, speed: 110 });
  }, { edge: glow > 0.5 ? C.good : C.line });
  if (k.hit(green, 1) > 0) p.ring(mix(0, -262, aside), 0, 210 + (1 - k.hit(green, 1)) * 60, C.good, 3, k.hit(green, 1) * 0.5);

  // Zero tests, on purpose.
  const none = k.during(zero - 0.1, not - 0.1, 0.3);
  p.box(-262, 0, 430, 330, { r: 12, fill: C.bg, a: none * 0.86 });
  p.number(-262, -12, "0", 150, C.ink, 13, none);
  p.text(-262, 96, "automated UI tests", { size: 18, color: C.soft, a: none });

  const center = k.go(not + 0.4, 1);
  const pack = smooth((k.t - travels) / Math.max(0.3, commit - travels));
  const wx = mix(mix(700, 235, k.go(look - 0.4, 1)), 0, center);
  const fix = k.t > fixed ? k.spring(fixed, 0.8) : 0;
  p.group({ x: mix(wx, 262, pack), y: mix(0, 150, pack) - Math.sin(pack * Math.PI) * 90, scale: mix(1, 0.13, pack) }, () => {
    app(p, k, { collide, feed, clicks, fix });
    viewfinder(p, k, film, catches, fixed);
  });

  // It ends up on the line of commits.
  const branch = k.go(fixed + 0.7, 0.9);
  p.line([-440, 150, 440, 150], C.line, 3, branch, branch);
  for (let i = 0; i < 4; i++) p.dot(-380 + i * 160, 150, 8, C.dim, k.go(fixed + 0.8 + i * 0.12, 0.3));
  const landed = k.t > commit ? k.spring(commit, 0.6) : 0;
  p.glow(262, 150, 130, C.good, 0.35 * landed);
  p.ring(262, 150, 42 * landed, C.good, 4, landed);
  burst(p, k, commit, 262, 150, { color: C.good, count: 20, speed: 220 });
}

function app(p: Pen, k: Clock, at: { collide: number; feed: number; clicks: number; fix: number }): void {
  const { fix } = at;
  const near = k.keys([at.collide - 0.6, 0], [at.collide, 1, "in"]) * (1 - fix);
  const broken = k.go(at.feed, 0.5) * (1 - fix);
  const flash = k.hit(at.collide, 0.6);
  appWindow(p, 0, 0, 430, 330, () => {
    p.box(-150, 0, 98, 272, { r: 8, fill: C.floor });
    lines(p, -186, -112, [62, 48, 56, 40], C.line, 24, 8);
    // The feed, which falls apart.
    for (let i = 0; i < 3; i++) {
      const slip = broken * (chance(i + 2) * 0.5 + 0.5);
      p.group({ x: 58 + slip * [38, -46, 60][i]!, y: -102 + i * 62 + slip * [22, 30, 18][i]!, turn: slip * [0.16, -0.21, 0.3][i]! }, () => {
        p.box(0, 0, 268, 52, { r: 8, fill: C.raised, edge: broken > 0.3 ? C.bad : C.line });
        p.dot(-108, 0, 13, [C.cool, C.good, C.warm][i]!);
        lines(p, -84, -9, [170 - i * 24, 110 + i * 16], C.dim, 17, 7);
      });
    }
    const y = 104;
    p.box(58 - 66 + near * 44, y, 116, 38, { r: 9, fill: C.agent });
    p.text(58 - 66 + near * 44, y, "Submit", { size: 15, bold: true });
    p.box(58 + 66 - near * 44, y + near * 9, 116, 38, { r: 9, fill: C.panel, edge: near > 0.5 ? C.bad : C.dim, edgeWidth: 2 });
    p.text(58 + 66 - near * 44, y + near * 9, "Cancel", { size: 15 });
    p.glow(58, y, 130, C.bad, flash * 0.6);
  }, { edge: fix > 0.6 ? C.good : broken > 0.4 ? C.bad : C.line });
  burst(p, k, at.collide, 58, 116, { color: C.bad, count: 16, speed: 190 });
}

function viewfinder(p: Pen, k: Clock, film: number, catches: number, fixed: number): void {
  const on = k.go(film, 0.5);
  if (on <= 0) return;
  const [w, h] = [mix(300, 246, k.spring(film)), mix(230, 194, k.spring(film))];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) p.line([sx * w, sy * (h - 32), sx * w, sy * h, sx * (w - 32), sy * h], C.ink, 4, on);
  p.dot(-w + 18, -h - 14, 6, C.bad, on * (Math.sin(k.t * 5) > -0.3 ? 1 : 0.2));
  p.text(-w + 32, -h - 14, `REC 00:0${Math.floor(Math.max(0, k.t - film)) % 10}`, { size: 14, mono: true, align: "start", a: on });
  const click = (k.t - k.say("clicks", 50.5) - 0.1) / 0.6;
  pointer(p, k.keys([film, 190], [film + 1.4, 40], [catches - 1.2, 20], [catches, 62]), k.keys([film, 160], [film + 1.4, -80], [catches - 1.8, -20], [catches - 0.4, 118]), click, 1.1, on * (1 - k.go(fixed - 0.4)));
  p.box(0, 0, 440, 340, { r: 12, fill: 0xffffff, a: k.hit(catches, 0.5) * 0.8 });
  const found = k.spring(catches + 0.1, 0.5) * (1 - k.go(fixed, 0.4));
  if (found > 0) p.box(58, 121, 200 * mix(1.3, 1, found), 66 * mix(1.5, 1, found), { r: 12, fill: C.bad, toAlpha: 0.12, a: found * 0.22 });
  if (found > 0) p.ring(58, 121, mix(150, 84, found), C.bad, 5, found);
}
