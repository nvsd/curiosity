import { agent, burst, check, eye, ground, lines, shadow } from "../kit/cast";
import { C, type Pen } from "../kit/pen";
import { chance, type Clock, easeIn, easeOut, mix, smooth } from "../kit/time";

const WINNERS = [3, 9, 15];
const HOME = { x: 0, y: 0 };

/** The way that one searcher takes: out from the middle, with bends. */
function branch(i: number): number[] {
  const angle = (i / 20) * Math.PI * 2 - Math.PI / 2 + 0.16;
  const far = 150 + chance(i + 1) * 70;
  const points: number[] = [];
  for (let s = 0; s <= 14; s++) {
    const u = s / 14;
    const bend = Math.sin(u * 5 + i * 1.9) * 0.16 * u;
    points.push(HOME.x + Math.cos(angle + bend) * far * u * 1.75, HOME.y + Math.sin(angle + bend) * far * u);
  }
  return points;
}
const BRANCHES = Array.from({ length: 20 }, (_, i) => branch(i));

/** Ch 2.1: the same attempt hits the same wall. From further away there are twenty other ways, and three of them become one engine. */
export function wideFanout(p: Pen, k: Clock): void {
  const wallAt = k.say("wall", 17.6);
  const back = k.say("step", 26.8);
  const twenty = k.say("twenty", 30.6);
  const industry = k.say("industry", 34.0);
  const graphics = k.say("graphics", 40.5);
  const dim = k.say("dim", 44.3);
  const map = k.say("map", 47.2);
  const three = k.say("three", 50.1);
  const converge = k.say("converge", 51.5);
  const engine = k.say("engine", 53.1);
  const spring = k.say("spring", 55.8);
  const smoothly = k.say("smoothly", 59.0);

  const wide = k.go(back, 2.2);
  const joined = k.go(converge, 1.3);
  p.camera(0, 0, mix(mix(1.9, 1, wide), 1.3, joined));

  deadEnd(p, k, wallAt, back, 1 - k.go(back + 0.5, 1.8));

  const out = k.go(twenty, 1.6);
  const rest = 1 - joined;
  if (out > 0) {
    BRANCHES.forEach((way, i) => {
      const wins = WINNERS.includes(i);
      // The right half reads blogs and repos, the left half papers.
      const practical = i < 10;
      const reads = k.during(practical ? industry : graphics, practical ? graphics - 1 : dim, 0.8);
      const dark = k.go(dim + chance(i) * 1.4, 0.7) * (wins ? 0 : 1);
      const seen = k.during(map - 0.3, three, 0.9);
      const grown = Math.min(1, out * (0.75 + chance(i + 9) * 0.5));
      const color = wins && k.t > dim ? C.agent : practical ? C.warm : C.cool;
      const a = mix(mix(0.5, 0.95, reads), 0.12, dark) + (wins ? 0 : seen * 0.3);
      p.line(way, color, wins ? 3 : 2, a * rest, grown);
      const at = Math.min(13, Math.floor(grown * 14));
      const [tx, ty] = [way[at * 2]!, way[at * 2 + 1]!];
      const [ex, ey] = [way[28]!, way[29]!];
      const home = joined * (wins ? 1 : 0);
      if (wins || rest > 0.02) {
        const [x, y] = grown >= 1 ? [ex, ey] : [tx, ty];
        agent(p, k, mix(x, Math.cos(k.t * 2 + i) * 34, home), mix(y, Math.sin(k.t * 2 + i) * 34, home) + 9, wins ? mix(12, 9, home) : 8, { color: wins ? C.agent : color, a: (wins ? 1 : mix(1, 0.2, dark) * rest) * (1 - k.go(engine, 0.4)), seed: i, plain: !wins, lookX: Math.sin(k.t * 2 + i) });
      }
      // What they find on the way.
      if (reads > 0.05 && i % 2 === 0) {
        const bob = Math.sin(k.t * 3 + i) * 3;
        p.group({ x: ex, y: ey - 27 + bob, scale: reads, a: reads * rest }, () => {
          if (practical) {
            p.box(0, 0, 34, 24, { r: 4, fill: C.raised, edge: C.warm });
            lines(p, -11, -4, [22, 14], C.warm, 8, 3);
          } else {
            p.box(0, 0, 22, 28, { r: 2, fill: C.raised, edge: C.cool });
            lines(p, -7, -7, [14, 14, 9], C.cool, 7, 2.4);
          }
        });
      }
    });
    p.glow(0, 0, 90, C.agent, 0.3 * k.hit(twenty, 1.4));
    p.text(300, 214, "Blogs, repos, war stories", { size: 16, color: C.warm, a: k.during(industry - 0.2, dim) * rest });
    p.text(-300, 214, "Papers, foundations", { size: 16, color: C.cool, a: k.during(graphics - 0.4, dim) * rest });
  }
  if (k.t > back + 1.2 && k.t < engine) agent(p, k, 0, 22, 24, { a: k.go(back + 1.2, 0.8) * (1 - joined), mood: k.t < twenty ? "wide" : k.t > dim ? "happy" : "calm", lookX: k.sway(4, 1.6), lookY: k.sway(7, 1.4) });
  core(p, k, engine, spring, smoothly);
}

/** A tunnel that ends. The drawing goes wrong each time that it hits the end. */
function deadEnd(p: Pen, k: Clock, wallAt: number, back: number, a: number): void {
  if (a <= 0.01) return;
  const words = k.say("raw", 11.0);
  p.group({ a }, () => {
    for (const side of [-1, 1]) p.line([-420, side * 62, 118, side * 62], C.line, 4);
    p.box(124, 0, 12, 128, { r: 4, fill: C.bad });
    const every = mix(2.6, 1.15, k.go(words, 1));
    const beat = (k.t - wallAt + every * 40) % every;
    const u = beat / every;
    const x = u < 0.45 ? mix(-110, 88, easeIn(u / 0.45)) : mix(88, -110, easeOut((u - 0.45) / 0.55));
    const hit = u >= 0.45 ? 1 - smooth((u - 0.45) / 0.3) : 0;
    p.glow(124, 0, 110, C.bad, 0.15 + hit * 0.5);
    // The picture it tries to make, from parts that don't stay in place.
    const drawing = k.during(words, back + 1);
    const off = (n: number) => (k.sway(n, 16) * 7 + (chance(n + Math.floor(k.t / every)) - 0.5) * 26) * drawing * k.go(wallAt - 1, 1);
    p.group({ x: 40, y: 0, a: drawing }, () => {
      p.shape([-34 + off(1), 26 + off(2), 4 + off(3), -34 + off(4), 36 + off(5), 28 + off(6)], C.raised, 1, C.bad, 2.5);
      p.ring(-22 + off(7), -20 + off(8), 13, C.bad, 2.5);
      p.line([-44 + off(9), 38 + off(3), 46 + off(2), 36 + off(8)], C.bad, 2.5);
    });
    agent(p, k, x - 20, 40, 22, { squash: 1 - hit * 0.32, lookX: 1, mood: hit > 0.2 ? "hurt" : "calm" });
  });
}

function core(p: Pen, k: Clock, engine: number, spring: number, smoothly: number): void {
  if (k.t < engine - 0.1) return;
  const on = k.spring(engine - 0.1, 0.8);
  p.glow(0, 0, 230, C.agent, 0.3 * on);
  p.group({ scale: on }, () => {
    for (let i = 0; i < 3; i++) p.ring(0, 0, 74 + i * 27, C.agent, 3, 0.75 - i * 0.18, k.t * (0.22 - i * 0.06) * (i % 2 ? -1 : 1), k.t * (0.22 - i * 0.06) * (i % 2 ? -1 : 1) + 0.72);
    p.dot(0, 0, 50, C.panel);
    p.ring(0, 0, 50, C.agent, 4);
    p.group({ a: 1 - k.go(smoothly + 0.4, 0.3) }, () => check(p, 0, 0, 38, k.go(engine + 0.3, 0.5), C.ink, 7));
  });
  // What it can do: one shape on a spring, and marks that follow a rhythm.
  const show = k.go(spring - 0.2, 0.5);
  const beat = (k.t - spring) % 1.3;
  const jump = beat < 0 ? 0 : 1 - Math.exp(-4 * beat) * Math.cos(beat * 13);
  p.box(-245, 0, 170, 3, { fill: C.line, a: show });
  p.box(-305 + jump * 120 * (Math.floor((k.t - spring) / 1.3) % 2 ? -1 : 1) + (Math.floor((k.t - spring) / 1.3) % 2 ? 120 : 0), 0, 36, 36, { r: 10, fill: C.ink, a: show });
  const run = k.go(k.say("cues", 58.2) - 0.4, 0.5);
  for (let i = 0; i < 9; i++) {
    const high = 10 + 40 * Math.abs(Math.sin(k.t * 4.2 - i * 0.55));
    p.box(178 + i * 17, 0, 8, high, { r: 4, fill: i % 3 === 1 ? C.agent : C.ink, a: run });
  }
  p.number(0, 0, "120", 38, C.ink, 5, k.go(smoothly + 0.6, 0.4));
  p.text(0, 32, "fps", { size: 11, color: C.soft, a: k.go(smoothly + 0.6, 0.4) });
  burst(p, k, engine, 0, 0, { color: C.agent, count: 30, speed: 330, seconds: 1.1, fall: 0 });
}

const CRATES = [
  { name: "Server 2", x: -168, long: 92, w: 78, word: "servers", near: 18.8, cut: "servers", cutNear: 49.5 },
  { name: "Server 3", x: -84, long: 150, w: 78, word: "servers", near: 18.8, cut: "servers", cutNear: 49.5 },
  { name: "Images", x: 2, long: 84, w: 82, word: "image", near: 20.2, cut: "image", cutNear: 50.5 },
  { name: "Auth proxy", x: 96, long: 146, w: 92, word: "proxies", near: 23.2, cut: "pipeline", cutNear: 50.9 },
  { name: "SVG retry", x: 152, long: 86, w: 86, word: "retry", near: 25.2, cut: "retry", cutNear: 51.9 },
  { name: "Cache bus", x: 204, long: 158, w: 88, word: "cache", near: 27.5, cut: "glue", cutNear: 52.3 },
] as const;

/** Ch 2.2: a plan hangs full of heavy parts. Each one that is cut lets the three that matter go up. */
export function planPruning(p: Pen, k: Clock): void {
  const twice = k.say("twice", 5.4);
  const repos = k.say("repos", 9.6);
  const dark = k.say("dark", 13.9);
  const bloated = k.say("bloated", 15.5);
  const fifty = k.say("fifty", 30.9);
  const ask = k.say("alternatives", 37.6);
  const drops = k.say("dropping", 43.2);
  const collapse = k.say("collapses", 54.0);
  const four = k.say("four", 57.3);
  const clean = k.say("clean", 58.6);
  const ships = k.say("ships", 61.1);

  const load = CRATES.reduce((sum, crate) => sum + k.go(k.say(crate.word, crate.near), 0.6) - k.go(k.say(crate.cut, crate.cutNear) + CRATES.indexOf(crate) % 2 * 0.25, 0.7), 0);
  const top = mix(-128, -92, load / 6) + k.sway(1, 0.8) * 4 - k.go(ships - 0.4, 1.4) * 60;
  const plan = k.go(bloated - 1, 1);
  p.camera(0, 0, k.keys([0, 1.16], [bloated, 1], [clean, 1], [ships, 1.14]));

  if (plan < 1) blueprint(p, k, twice, repos, dark, 1 - plan);
  if (plan <= 0) return;

  // Seconds, large enough to feel.
  const worth = k.t < collapse ? Math.round(mix(4, 48, k.go(bloated + 1.5, fifty - bloated - 1.5))) : Math.round(mix(48, 4, k.go(collapse, four - collapse)));
  const heat = (worth - 4) / 44;
  const numberX = mix(-385, 0, k.go(four, 1));
  p.number(numberX, mix(-20, 88, k.go(four, 1)), String(worth), mix(96, 130, k.go(four, 1)), heat > 0.5 ? C.bad : heat > 0.15 ? C.warm : C.good, 12, plan);
  p.text(numberX, mix(56, 184, k.go(four, 1)), "seconds to build", { size: 16, color: C.soft, a: plan });

  const lean = k.sway(3, 0.9) * (2 + load);
  p.group({ x: 20 - 20 * k.go(four, 1), y: top + lean, scale: 1.22, a: plan }, () => {
    CRATES.forEach((crate, i) => {
      const at = k.say(crate.word, crate.near) + (i % 2) * 0.3;
      const cut = k.say(crate.cut, crate.cutNear) + (i % 2) * 0.25;
      const age = Math.max(0, k.t - cut);
      const swing = k.sway(i + 2, 1.1) * 6 + k.hit(at, 0.9) * Math.sin(k.t * 16) * 9;
      const y = mix(-20, crate.long, k.spring(at, 0.8)) + 560 * age * age;
      if (k.t < at || age > 0.9) return;
      if (age <= 0) p.line([crate.x, 26, crate.x + swing, y - 20], C.dim, 2.5);
      p.group({ x: crate.x + swing + age * (i - 2.5) * 40, y, turn: age * (chance(i) - 0.5) * 5 }, () => {
        const asked = k.during(ask - 0.3 + i * 0.12, ask + 3.6) + k.during(drops - 0.2 + i * 0.12, drops + 3);
        p.box(0, 0, crate.w, 42, { r: 7, fill: C.raised, edge: asked > 0.4 ? C.ink : C.bad, edgeWidth: 2 });
        p.text(0, 0, asked > 0.4 ? "?" : crate.name, { size: asked > 0.4 ? 20 : 13, bold: asked > 0.4 });
      });
    });
    ["Research", "Engine", "Voice"].forEach((name, i) => {
      const x = (i - 1) * 152;
      if (i < 2) p.line([x + 60, 0, x + 92, 0], load < 0.5 && k.t > clean - 0.5 ? C.good : C.dim, 5);
      const good = k.go(clean + i * 0.15, 0.4);
      p.glow(x, 0, 120, C.good, 0.2 * good);
      p.box(x, 0, 122, 58, { r: 12, fill: C.raised, edge: good > 0.5 ? C.good : C.ink, edgeWidth: 2.5 });
      p.text(x, 0, name, { size: 18, bold: true });
    });
  });
  // The person asks, and then cuts.
  const asking = k.during(k.say("blunt", 33.9) - 0.4, drops + 3.2);
  p.group({ x: 392, y: -10, scale: k.spring(k.say("blunt", 33.9) - 0.4), a: asking }, () => eye(p, k, 0, 0, 40, -0.8, 0.5));
  p.text(392, 48, k.t < drops - 1.4 ? "What else works?" : "What if it's gone?", { size: 17, bold: true, a: asking * k.go(ask - 1.2) });
  burst(p, k, ships, 0, top, { color: C.good, count: 26, speed: 280 });
}

/** Guessing in the dark, until there is something real to look at. */
function blueprint(p: Pen, k: Clock, twice: number, repos: number, dark: number, a: number): void {
  const lit = k.go(repos - 0.6, 1.4);
  const beamX = k.keys([0, -150], [k.time(2), 90], [k.time(4), -60], [repos - 1, 60], [repos, 0]);
  p.group({ a }, () => {
    p.glow(beamX, 10, mix(130, 420, lit), C.ink, mix(0.2, 0.1, lit));
    const near = (x: number) => Math.max(lit, 1 - Math.min(1, Math.abs(x - beamX) / 120));
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 190;
      const real = k.go(k.say("pull", 7.6) + i * 0.4, 0.8);
      p.box(x, 0, 156, 176, { r: 10, fill: C.panel, edge: C.dim, a: near(x) * (1 - real) * 0.8 });
      p.text(x, 0, "?", { size: 28, color: C.dim, a: near(x) * (1 - real) });
      p.group({ x, y: mix(-330, 0, easeOut(real)), a: real }, () => {
        p.box(0, 0, 156, 176, { r: 10, fill: C.raised, edge: [C.cool, C.warm, C.good][i]!, edgeWidth: 2 });
        p.text(-60, -64, ["repo one", "repo two", "repo three"][i]!, { size: 14, mono: true, align: "start" });
        for (let row = 0; row < 6; row++) p.box(-58 + (row % 3) * 13 + (70 - (row % 2) * 24) / 2, -36 + row * 19, 70 - (row % 2) * 24, 7, { r: 3, fill: [C.cool, C.warm, C.good][i]!, a: 0.35 + 0.5 * k.go(repos + row * 0.12) });
      });
    }
    ground(p, 142, 0.7);
    shadow(p, beamX, 142, 26);
    const hop = k.hit(twice, 0.4) * 14;
    agent(p, k, beamX, 142 - hop, 28, { lookY: -1, lookX: k.sway(2, 1.5), mood: k.t > repos && k.t < dark ? "happy" : lit < 0.5 ? "wide" : "calm" });
  });
}
