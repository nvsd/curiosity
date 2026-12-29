import { agent, appWindow, burst, check, eye, ground, lines, pointer, shadow } from "../kit/cast";
import { C, type Pen } from "../kit/pen";
import { commits, door, shot, stopwatch, view } from "../kit/props";
import { type Clock, easeIn, mix, smooth } from "../kit/time";

const FLOOR = 130;

/** Ch 4.1: three doors that only people can open. Without them the agent walks in, and goes around ten times as fast. */
export function agentDoorway(p: Pen, k: Clock): void {
  const byproduct = k.say("byproduct", 6.4);
  const being = k.say("agent", 9.4);
  const setups = k.say("setups", 12.5);
  const slams = k.say("slams", 17.0) + 0.2;
  const login = k.say("login", 18.0) + 0.3;
  const oauth = k.say("OAuth", 19.6);
  const hidden = k.say("hidden", 21.0);
  const human = k.say("human", 22.8);
  const down = k.say("wall", 27.0);
  const walk = k.say("walk", 32.4);
  const app = k.say("app", 34.6);
  const loop = k.say("log", 44.3);
  const speed = k.say("speed", 50.7);

  const second = k.go(setups - 1, 0.9);
  const third = k.go(loop - 1.2, 1);
  if (second < 1) shift(p, k, byproduct, being, 1 - second);
  if (second > 0 && third < 1) {
    p.group({ a: second * (1 - third) }, () => {
      const inside = k.go(app - 0.3, 1.2);
      const jolt = (k.hit(slams, 0.4) + k.hit(login, 0.3) + k.hit(oauth, 0.3) + k.hit(hidden, 0.3)) * 6;
      p.camera(mix(0, 250, inside) + k.sway(1, 30) * jolt, k.sway(3, 33) * jolt, mix(1, 1.12, inside));
      ground(p, FLOOR);
      runningApp(p, k, app);
      const doors = [["Log in", login, -110], ["OAuth", oauth, 14], ["Hidden state", hidden, 138]] as const;
      doors.forEach(([name, at, x], i) => {
        const drop = k.t < at ? -430 * (1 - easeIn((k.t - at + 0.32) / 0.32)) : 0;
        const age = Math.max(0, k.t - down - i * 0.16);
        const shown = k.t < at - 0.32 ? 0 : 1 - smooth((age - 0.4) / 0.6);
        door(p, x + age * 60, FLOOR, name, { a: shown, turn: age * 1.5, drop: drop + age * age * 160, red: k.hit(at, 0.9) });
        burst(p, k, at, x, FLOOR, { count: 14, color: C.soft, from: Math.PI, to: Math.PI * 2, speed: 200 });
        burst(p, k, down + i * 0.16, x, 30, { count: 18, color: C.bad, speed: 280, seed: i + 5 });
      });
      // Someone has to click for it, again and again.
      const clicking = k.during(human - 0.3, down - 0.3);
      const every = 0.55;
      const n = Math.floor(Math.max(0, k.t - human) / every);
      const u = ((k.t - human) % every) / every;
      const goal = (i: number) => [-110, 14, 138][i % 3]!;
      pointer(p, mix(goal(n + 2), goal(n), smooth(u * 1.8)), FLOOR - 32, (u - 0.5) * 2, 1.4, clicking);
      p.group({ a: clicking, x: 14, y: -128, scale: k.spring(human - 0.3) }, () => eye(p, k, 0, 0, 34, Math.sin(k.t * 8), 0.9, 0.62));

      // It writes code before it looks at the app.
      const wrote = k.say("writes", 14.0);
      for (let i = 0; i < 6; i++) {
        const w = [96, 60, 118, 78, 104, 50][i]!;
        const grown = k.go(wrote - 0.3 + i * 0.22, 0.3);
        p.box(-386 + (i % 3) * 14 + (w * grown) / 2, -92 + i * 19, w * grown, 8, { r: 4, fill: [C.cool, C.warm, C.good][i % 3]!, a: 1 - k.go(slams - 1.3, 0.4) });
      }
      const x = k.keys([setups, -430], [slams - 0.6, -330], [slams, -190, "in"], [slams + 0.5, -262, "out"], [walk, -262], [app, 262]);
      const step = k.t > walk && k.t < app ? Math.abs(Math.sin((k.t - walk) * 9)) * 13 : 0;
      const waits = k.t > hidden + 0.6 && k.t < down;
      shadow(p, x, FLOOR, 32);
      agent(p, k, x, FLOOR - step, 36, { squash: 1 - k.hit(slams, 0.4) * 0.35, lookX: 0.8, lookY: waits ? -0.5 : 0, mood: k.hit(slams, 1.3) > 0 ? "hurt" : waits ? "tired" : k.t > down ? "happy" : "calm" });
      tools(p, k);
    });
  }
  if (third > 0) p.group({ a: third }, () => spin(p, k, loop, speed));
}

/** First people have the product. Then the agent has it, and people get a view of it. */
function shift(p: Pen, k: Clock, byproduct: number, being: number, a: number): void {
  p.group({ a }, () => {
    const turn = k.go(byproduct - 0.4, 1.8);
    const made = k.spring(byproduct + 0.8);
    p.line([-60, 10, 190, 10], C.agent, 4, 0.8, k.go(byproduct + 0.3, 0.8));
    p.group({ x: mix(0, 235, turn), y: 0, scale: mix(1, 0.56, turn) }, () => {
      appWindow(p, 0, 0, 330, 220, () => {
        p.box(-105, 0, 86, 160, { r: 7, fill: C.floor });
        lines(p, -136, -56, [54, 40, 60], C.line, 22, 7);
        p.box(54, -34, 190, 88, { r: 8, fill: C.raised });
        lines(p, -34, 34, [170, 120], C.dim, 18, 7);
      });
    });
    p.group({ x: mix(0, 235, turn), y: mix(-160, -104, turn), scale: k.spring(k.say("humans", 4.8) - 1.4) }, () => eye(p, k, 0, 0, mix(44, 32, turn), 0, 0.9));
    p.glow(-160, 0, 230, C.agent, 0.3 * made);
    p.group({ x: -160, scale: made }, () => {
      for (let i = 0; i < 3; i++) {
        const at = k.t * (0.8 + i * 0.25) + i * 2;
        p.ring(0, 0, 84 + i * 20, C.agent, 2.4, 0.5, at / 7, at / 7 + 0.6);
      }
    });
    agent(p, k, mix(-520, -160, k.go(k.time(5), 1.4)), 58, 58, { lookX: 0.8, mood: k.t > being - 0.4 ? "happy" : "calm" });
  });
}

function runningApp(p: Pen, k: Clock, app: number): void {
  const lit = k.go(app - 0.3, 0.7);
  p.glow(345, 10, 270, C.good, 0.2 * lit);
  appWindow(p, 345, -4, 270, 250, () => {
    p.box(-94, 0, 56, 196, { r: 7, fill: C.floor });
    for (let i = 0; i < 3; i++) p.box(34, -64 + i * 54, 172, 42, { r: 8, fill: C.raised, edge: lit > 0.5 ? C.good : C.line });
  }, { edge: lit > 0.5 ? C.good : C.line });
}

/** What the product gives an agent to work with. */
function tools(p: Pen, k: Clock): void {
  const plugs = [["CLI", k.say("CLI", 36.7), -86], ["MCP", k.say("MCP", 38.0), -26], ["Plugins", k.say("plugins", 40.5), 34]] as const;
  plugs.forEach(([name, at, y], i) => {
    const come = k.go(at - 0.35, 0.45);
    const x = mix(-180, 130, come);
    const color = [C.cool, C.warm, C.good][i]!;
    p.line([x - 340, y, x, y], color, 5, come * 0.8);
    p.box(x + 4, y, 118, 44, { r: 10, fill: color, a: come });
    for (const s of [-1, 1]) p.box(x + 70, y + s * 9, 20, 6, { r: 2, fill: C.soft, a: come });
    p.text(x + 4, y, name, { size: 17, bold: true, color: C.bg, a: come });
    burst(p, k, at + 0.1, 214, y, { count: 12, color, speed: 160 });
  });
}

/** Four steps that the agent does alone, faster each time around. */
function spin(p: Pen, k: Clock, loop: number, speed: number): void {
  const steps = [["Log in", loop], ["Open", k.say("open", 45.3)], ["Snapshot", k.say("snapshot", 47.0)], ["Check", k.say("check", 47.9)]] as const;
  const fast = Math.max(0, k.t - steps[3][1] - 0.5);
  const round = steps.slice(1).reduce((sum, [, at]) => sum + k.go(at - 0.3, 0.5), 0) + fast * fast * 1.25;
  const [rx, ry] = [250, 128];
  const ring: number[] = [];
  for (let i = 0; i <= 60; i++) ring.push(Math.cos((i / 60) * Math.PI * 2) * rx, Math.sin((i / 60) * Math.PI * 2) * ry);
  p.line(ring, C.line, 5);
  const heat = smooth(fast / 2.6);
  p.glow(0, 0, 330, C.agent, 0.24 * heat);
  const at = (n: number): [number, number] => [Math.cos((n / 4) * Math.PI * 2 - Math.PI / 2) * rx, Math.sin((n / 4) * Math.PI * 2 - Math.PI / 2) * ry];
  for (let i = 1; i < 16; i++) {
    const [x, y] = at(round - i * 0.055 * Math.min(1, fast));
    p.dot(x, y, 24 - i * 1.2, C.agent, 0.3 * heat * (1 - i / 16));
  }
  steps.forEach(([name, when], i) => {
    const [x, y] = at(i);
    const on = k.go(when, 0.3);
    p.box(x, y, 118, 44, { r: 22, fill: on > 0.5 ? C.good : C.raised, edge: on > 0.5 ? C.good : C.line, edgeWidth: 2 });
    p.text(x, y, name, { size: 17, bold: true, color: on > 0.5 ? 0x0b2a1f : C.soft });
  });
  const [x, y] = at(round);
  agent(p, k, x, y - 14 * (1 - heat), 25, { mood: heat > 0.3 ? "happy" : "calm", lookX: Math.cos(round * 1.6) });
  const ten = k.spring(k.say("tenfold", 51.6) - 0.3, 0.6);
  p.group({ scale: ten }, () => p.number(0, 0, "10×", 96, C.ink, 12));
  p.text(0, 0, "iteration speed", { size: 18, color: C.soft, a: k.during(speed - 0.8, speed + 0.4, 0.3) });
}

const VIEWS = ["Chat", "Issues", "Changes", "Run Detail"] as const;

/** Ch 4.2: the agent films its own work. Four views become a strip, and the strip goes with the commit. */
export function filmHarness(p: Pen, k: Clock): void {
  const record = k.say("record", 3.4);
  const point = k.say("T3", 9.9);
  const film = k.say("film", 24.6);
  const visits = [k.say("Chat", 30.1), k.say("Issues", 30.4) + 0.6, k.say("Changes", 32.0) + 0.5, k.say("Detail", 33.4) + 0.4];
  // It goes through all views once, and then again to take a picture of each.
  const cues = [k.say("flashing", 35.7), k.say("snapping", 37.4), k.say("signed-in", 38.5), k.say("screenshots", 39.1) + 0.6];
  const strip = k.say("strip", 40.7);
  const prefer = k.say("videos", 43.2);
  const attach = k.say("attach", 46.4);
  const commit = k.say("commit", 48.5);
  const anyone = k.say("anyone", 49.8);
  const seconds = k.say("seconds", 52.8);

  const study = k.during(k.say("blueprint", 6.6) - 0.6, film - 2.6, 0.7);
  const intro = 1 - k.go(k.say("blueprint", 6.6) - 0.8, 0.6);
  if (intro > 0.01) p.group({ a: intro }, () => {
    appWindow(p, 40, -8, 420, 270, () => view(p, 0, 360, 190, C.cool));
    camera(p, k, 376, 0, 1.45, k.spring(record - 0.4), k.go(record + 0.4));
    agent(p, k, -290, 126, 50, { mood: "happy", lookX: 0.9, lookY: -0.4 });
    pointer(p, mix(20, 160, k.go(k.time(1.4), 1.2)), mix(70, -40, k.go(k.time(1.4), 1.2)), (k.t - k.time(2.7)) / 0.6, 1.4);
  });
  if (study > 0.01) p.group({ a: study }, () => reading(p, k, point, film));

  const set = k.go(film - 2.4, 0.9) * (1 - k.go(prefer - 1.2, 0.7));
  if (set > 0.01) p.group({ a: set }, () => {
    const stops = [...visits, ...cues];
    const stop = stops.reduce((n, at) => n + (k.t > at - 0.4 ? 1 : 0), 0) - 1;
    const now = stop < 0 ? -1 : stop % 4;
    p.text(-452, -196, "Steps", { size: 18, bold: true, align: "start" });
    VIEWS.forEach((name, i) => {
      const come = k.go(film - 1.4 + i * 0.25, 0.4);
      const y = -154 + i * 42;
      p.box(-372, y, 170, 34, { r: 8, fill: i === now ? C.agent : C.raised, a: come });
      p.text(-446, y, name, { size: 16, bold: i === now, align: "start", a: come });
      check(p, -303, y, 13, k.go(cues[i]! + 0.2, 0.3), i === now ? C.ink : C.good);
    });
    const flash = Math.max(...cues.map((at) => k.hit(at + 0.35, 0.5)));
    appWindow(p, 30, -72, 430, 262, () => {
      VIEWS.forEach((_, i) => p.box(-190, -78 + i * 34, 24, 24, { r: 6, fill: i === now ? C.agent : C.raised }));
      p.group({ x: 28 }, () => view(p, Math.max(0, now), 330, 180, [C.cool, C.warm, C.good, C.agent][Math.max(0, now)]!));
      p.box(0, -12, 430, 262, { r: 12, fill: 0xffffff, a: flash * 0.85 });
    });
    const goal = (i: number) => -138 + Math.max(0, i) * 34;
    pointer(p, k.keys([film, 190], [visits[0]! - 0.4, -158]), k.keys([film, 20], ...stops.flatMap((at, i) => [[at - 0.35, goal(i % 4)], [at + 0.1, goal(i % 4)]] as const)), (k.t - stops[Math.max(0, stop)]! + 0.1) / 0.5, 1.3);
    camera(p, k, 372, -66, 1.35, k.spring(film - 0.6), 1);
    agent(p, k, 372, 78, 40, { lookX: -0.9, lookY: -0.3, mood: flash > 0.2 ? "happy" : "calm" });
  });

  // The strip of proof, which gets a picture with each flash.
  const goes = smooth((k.t - attach) / Math.max(0.4, commit - attach));
  const open = k.go(anyone - 0.4, 1);
  const aside = k.go(prefer - 1.2, 0.8);
  p.group({ x: mix(0, 0, goes), y: mix(mix(148, 0, aside * (1 - goes)), mix(130, -44, open), goes), scale: mix(1, mix(0.2, 1.45, open), goes) }, () => {
    const w = 560 * k.go(cues[0]! - 0.4, 0.8);
    const gif = 1 - k.go(prefer - 0.8, 0.6) * (1 - goes);
    p.box(0, 0, w, 116, { r: 10, fill: 0x050506, edge: C.line, a: gif });
    for (let i = 0; i < 18; i++) if (Math.abs(i - 8.5) * 31 < w / 2 - 10) for (const s of [-1, 1]) p.box((i - 8.5) * 31, s * 50, 13, 8, { r: 2, fill: C.line, a: gif });
    cues.forEach((at, i) => {
      const u = k.go(at + 0.5, 0.7);
      if (u <= 0) return;
      shot(p, mix(30, (i - 1.5) * 134, u), mix(-220, 0, u) - Math.sin(u * Math.PI) * 30, mix(200, 118, u), i, { a: gif, turn: (1 - u) * 0.5 });
    });
  });
  burst(p, k, strip, 0, 148, { count: 22, color: C.warm, speed: 260 });

  const versus = k.during(prefer - 0.8, attach - 0.1, 0.5);
  if (versus > 0.01) p.group({ a: versus }, () => {
    const wins = k.go(k.say("over", 44.1), 0.7);
    p.group({ x: mix(-190, -110, wins), scale: mix(1, 1.22, wins) }, () => {
      p.glow(0, 0, 260, C.agent, 0.3 * wins);
      appWindow(p, 0, 0, 300, 210, () => {
        const beat = (k.t * 0.8) % 1;
        agent(p, k, mix(-90, 90, beat), 40 - Math.abs(Math.sin(beat * Math.PI * 2)) * 60, 24, { lookX: 1, mood: "happy" });
        p.box(-120 + beat * 120, 74, 240 * beat, 5, { r: 2, fill: C.agent });
      });
      p.text(0, 128, "GIF", { size: 20, bold: true });
    });
    p.group({ x: mix(220, 292, wins), y: wins * 20, scale: mix(1, 0.72, wins), a: mix(1, 0.4, wins) }, () => {
      p.box(0, 0, 260, 210, { r: 10, fill: C.floor, edge: C.line });
      for (let i = 0; i < 11; i++) p.box(-112 + (150 + ((i * 47 + Math.floor(k.t * 7) * 31) % 74)) / 2, -86 + i * 17, 150 + ((i * 47 + Math.floor(k.t * 7) * 31) % 74), 5, { r: 2, fill: i % 4 === 2 ? C.warm : C.dim, a: 0.7 });
      p.text(0, 128, "Logs", { size: 20, bold: true });
    });
  });

  commits(p, 130, k.go(attach - 0.2, 0.8), k.go(attach - 0.2, 0.4));
  p.ring(0, 130, 46 * k.spring(commit, 0.6), C.good, 5, k.go(commit, 0.2) * (1 - open * 0.4));
  burst(p, k, commit, 0, 130, { count: 24, color: C.good, speed: 260 });
  const passed = Math.min(3, Math.max(0, ((k.t - seconds + 1.9) / 1.9) * 3));
  p.group({ x: -84, y: -172, scale: k.spring(anyone), a: open }, () => eye(p, k, 0, 0, 38, Math.sin(k.t * 3) * 0.8, 0.8));
  stopwatch(p, 84, -172, 36, passed / 3, C.good, String(Math.ceil(passed)), k.go(k.say("see", 50.9), 0.4));
}

function camera(p: Pen, k: Clock, x: number, y: number, scale: number, shown: number, on: number): void {
  p.group({ x, y, scale: scale * shown }, () => {
    p.shape([-26, -13, -50, -25, -50, 19, -26, 7], C.dim);
    p.box(6, -2, 68, 46, { r: 8, fill: C.raised, edge: C.soft, edgeWidth: 2.4 });
    for (const s of [-1, 1]) {
      p.dot(6 + s * 17, -40, 16, C.raised);
      p.ring(6 + s * 17, -40, 15, C.soft, 2.4);
      const turn = k.t * 2.4 * on;
      p.line([6 + s * 17 - Math.cos(turn) * 11, -40 - Math.sin(turn) * 11, 6 + s * 17 + Math.cos(turn) * 11, -40 + Math.sin(turn) * 11], C.soft, 2.4);
    }
    p.dot(28, -14, 4.5, C.bad, on * (Math.sin(k.t * 5) > -0.2 ? 1 : 0.15));
  });
}

/** The agent reads how another project does it, and finds the scripts that take pictures. */
function reading(p: Pen, k: Clock, point: number, film: number): void {
  const found = k.go(k.say("harnesses", 17.1) - 0.3, 0.5);
  appWindow(p, 60, 0, 520, 330, () => {
    p.text(-238, -128, "T3 Code", { size: 20, bold: true, align: "start", a: k.go(point - 2.2) });
    ["src", "docs", "AGENTS.md", "dev harness", "capture script"].forEach((name, i) => {
      const come = k.go(point - 1.8 + i * 0.35, 0.5);
      const hit = i > 2 ? found : i === 2 ? k.during(k.say("instructions", 14.4) - 0.3, k.say("work", 15.2) + 0.4) : 0;
      const y = -86 + i * 46;
      p.box(-116, y, 236, 36, { r: 8, fill: hit > 0.5 ? 0x5a2412 : C.raised, a: come });
      p.text(-222, y, name, { size: 16, mono: true, align: "start", a: come });
    });
    const code = k.go(k.say("scripts", 18.0) - 0.3, 1.4);
    p.box(136, 6, 216, 222, { r: 10, fill: C.floor, a: k.go(point + 1) });
    for (let i = 0; i < 10; i++) {
      const w = [120, 84, 150, 110, 60, 140, 96, 130, 70, 44][i]!;
      const on = Math.max(k.go(point + 1.2 + i * 0.1, 0.4) * 0.45, smooth(code * 10 - i));
      p.box(46 + (i % 4) * 10 + w / 2, -82 + i * 19.5, w, 7, { r: 3, fill: on > 0.5 ? [C.cool, C.warm, C.good][i % 3]! : C.dim, a: on });
    }
  });
  const y = k.keys([point, -60], [point + 2, 40], [film - 6, 60]);
  p.shape([-268, 122, -56, y - 24, -56, y + 26], C.ink, 0.06);
  agent(p, k, -300, 160, 48, { lookX: 0.9, lookY: -0.5 + k.sway(3, 2) * 0.4, mood: found > 0.6 && k.t < film - 3 ? "happy" : "calm" });
}
