import { agent, appWindow, burst, check, eye, lines, pointer } from "../kit/cast";
import { C, type Pen } from "../kit/pen";
import { commits, gear, shot, shredded } from "../kit/props";
import { type Clock, mix, smooth } from "../kit/time";

/** Ch 6.1: one day of work. The sun goes across the sky while an outcome becomes a mockup, an app, proof and a merge. */
export function bwfGitRiver(p: Pen, k: Clock): void {
  const outcome = k.say("outcome", 11.0);
  const mockup = k.say("mockup", 18.3);
  const twice = k.say("twice", 21.3);
  const fly = k.say("fly", 24.1);
  const filled = k.say("ring", 28.5);
  const app = k.say("inside", 31.9);
  const proof = k.say("proof", 36.5);
  const linked = k.say("linked", 41.6);
  const vanish = k.say("vanish", 44.9);
  const look = k.say("look", 49.4);
  const merge = k.say("merge", 55.0);

  sky(p, k, merge);
  const first = 1 - k.go(mockup - 1.4, 0.7);
  if (first > 0.01) p.group({ a: first }, () => {
    // The pieces of the chapters before this one, which come together as one day.
    const joined = k.go(k.say("together", 1.4) - 0.3, 1.1);
    const gone = k.go(outcome - 1.7, 0.6);
    p.group({ x: 60, y: 30, a: 1 - gone }, () => {
      const round = k.t * 0.5;
      const far = mix(1.7, 1, joined);
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2 + round;
        const [x, y] = [Math.cos(angle) * 205 * far, Math.sin(angle) * 126 * far];
        const come = k.spring(k.time(0.1 + i * 0.16));
        if (i === 0) gear(p, x, y, 28 * come, k.t, C.cool);
        else if (i === 3) eye(p, k, x, y, 30 * come, 0, 0);
        else shot(p, x, y, 88, i, { scale: come });
      }
      p.number(0, 0, "24", 84, C.ink, 10, k.go(k.say("twenty-four-hour", 4.0)));
      p.text(0, 62, "hours", { size: 18, color: C.soft, a: k.go(k.say("twenty-four-hour", 4.0) + 0.3) });
    });
    const plan = k.spring(outcome - 1.3);
    p.group({ x: -120, y: 26, scale: plan }, () => {
      p.box(0, 0, 330, 176, { r: 14, fill: C.ink });
      p.text(-140, -54, "What people get", { size: 20, bold: true, align: "start", color: C.onPaper });
      const written = k.go(outcome, 1);
      lines(p, -140, -14, [250 * written, 206 * written, 230 * written], 0xb9bab5, 24, 9);
    });
    ["Assets", "Decisions"].forEach((name, i) => {
      const at = [k.say("assets", 14.0), k.say("decisions", 15.0)][i]!;
      const come = k.spring(at - 0.2);
      p.line([46, 26, 150, -22 + i * 96], C.agent, 3.5, 0.7, k.go(at - 0.4, 0.4));
      p.group({ x: 236, y: -22 + i * 96, scale: come }, () => {
        p.box(0, 0, 170, 60, { r: 12, fill: C.raised, edge: C.agent, edgeWidth: 2 });
        p.text(0, 0, name, { size: 18, bold: true });
      });
    });
    agent(p, k, mix(-460, -374, k.go(k.time(1), 1)), 114, 42, { lookX: 0.9, mood: k.t > outcome ? "happy" : "calm" });
  });

  const second = k.during(mockup - 1.1, app - 1.6, 0.6);
  if (second > 0.01) p.group({ a: second }, () => {
    const round = k.go(twice - 0.9, 0.5) + k.go(twice + 0.3, 0.5);
    p.group({ x: -230, y: 20 }, () => {
      for (let i = 0; i < 3; i++) {
        const own = i === 0 ? 1 : k.go([0, twice - 0.9, twice + 0.3][i]!, 0.6);
        const back = Math.max(0, round - i);
        if (own <= 0) continue;
        p.group({ x: -back * 22, y: -back * 20 + (1 - own) * 40, scale: 1 - back * 0.06, a: own * (1 - back * 0.35) }, () => status(p, k, i, i === 0 ? k.go(mockup - 0.5, 1.4) : 1));
      }
    });
    // Changes go to main as cards, and the checks close a ring.
    const [mx, my] = [280, 20];
    const full = k.go(k.say("cards", 25.9), filled - k.say("cards", 25.9) + 0.2);
    p.glow(mx, my, 210, C.good, 0.12 + 0.35 * full);
    p.ring(mx, my, 92, C.line, 12, k.go(fly - 0.8));
    p.ring(mx, my, 92, C.good, 12, 1, 0, full);
    p.text(mx, my, "main", { size: 24, bold: true, a: k.go(fly - 0.8) });
    for (let i = 0; i < 6; i++) {
      const u = (k.t - fly - i * 0.55) / 1.1;
      if (u <= 0 || u >= 1) continue;
      const e = smooth(u);
      p.group({ x: mix(-90, mx, e), y: mix(20, my, e) - Math.sin(e * Math.PI) * (70 + (i % 3) * 34), turn: (e - 0.5) * 0.7, scale: mix(1, 0.4, e) }, () => {
        p.box(0, 0, 96, 60, { r: 8, fill: C.ink });
        lines(p, -34, -10, [66, 44], [C.good, C.cool, C.warm][i % 3]!, 18, 7);
      });
    }
    burst(p, k, filled, mx, my, { count: 30, color: C.good, speed: 330 });
  });

  const third = k.during(app - 1.6, look - 1, 0.7);
  if (third > 0.01) p.group({ a: third }, () => {
    const shots = [k.say("signed-in", 35.9), proof + 0.5, k.say("every", 37.7), k.say("affected", 38.2) + 0.5];
    const flash = Math.max(...shots.map((at) => k.hit(at, 0.5)));
    const goes = k.go(linked - 0.4, 1);
    appWindow(p, 0, -22, 420, 230, () => {
      p.group({ x: 40, a: 0.9 }, () => status(p, k, 2, 1, 0.8));
      p.box(-160, 0, 68, 176, { r: 8, fill: C.floor });
      p.box(0, -12, 420, 230, { r: 12, fill: 0xffffff, a: flash * 0.8 });
    }, { edge: k.t > app ? C.good : C.line, a: 1 - goes * 0.8 });
    agent(p, k, mix(-460, -160, k.go(app - 0.6, 1.3)), 88 - Math.abs(Math.sin(k.go(app - 0.6, 1.3) * Math.PI * 2)) * 34, 36, { a: 1 - goes, mood: k.t > app + 0.6 ? "happy" : "calm", lookX: 0.8 });
    commits(p, 170, k.go(linked - 1.6, 1), k.go(linked - 1.6));
    shots.forEach((at, i) => {
      const u = k.go(at, 0.7);
      const side = i % 2 ? 1 : -1;
      const [hx, hy] = [side * 358, i < 2 ? -78 : 48];
      const down = k.go(linked - 0.4 + i * 0.12, 0.8);
      shot(p, mix(mix(0, hx, u), (i - 1.5) * 128, down), mix(mix(-20, hy, u), 60, down), mix(170, 118, down), i, { a: u, scale: 0.6 + 0.4 * k.spring(at) });
      p.line([(i - 1.5) * 128, 104, 0, 162], C.good, 3, 0.8, k.go(linked + 0.5 + i * 0.12, 0.5));
    });
    p.ring(0, 170, 20, C.good, 5, k.go(linked + 0.7));
    const file = k.spring(k.say("mockup", 44.2) - 0.2, 0.5);
    p.group({ x: 372, y: -40, scale: file }, () => {
      const torn = Math.max(0, (k.t - vanish) / 1);
      if (torn < 1) shredded(p, k, 0, 0, 120, 120, torn, C.ink);
      p.text(0, 0, "mockup", { size: 17, bold: true, color: C.onPaper, a: 1 - k.go(vanish, 0.12) });
    });
  });

  const last = k.go(look - 1.2, 0.8);
  if (last > 0) p.group({ a: last }, () => {
    const pressed = k.t > merge ? 1 : 0;
    appWindow(p, 70, 14, 560, 300, () => {
      const checked = [k.say("change", 49.8), k.say("proof", 51.8), k.say("outcome", 53.9)];
      ["The change", "The proof", "The outcome"].forEach((name, i) => {
        const on = k.go(checked[i]! - 0.1, 0.35);
        p.ring(-246, -82 + i * 52, 13, on > 0.5 ? C.good : C.dim, 3);
        check(p, -246, -82 + i * 52, 14, on);
        p.text(-222, -82 + i * 52, name, { size: 18, bold: on > 0.5, align: "start", color: on > 0.5 ? C.ink : C.soft });
      });
      for (let i = 0; i < 4; i++) shot(p, 60 + (i % 2) * 142, -62 + Math.floor(i / 2) * 98, 128, i, { edge: k.t > checked[1]! ? C.good : C.ink });
      p.group({ x: -172, y: 98, scale: 1 - 0.08 * k.hit(merge, 0.3) }, () => {
        p.box(0, 0, 176, 48, { r: 12, fill: pressed ? C.good : 0x1f7d58 });
        p.text(0, 0, pressed ? "Merged" : "Merge", { size: 20, bold: true });
      });
    }, { edge: pressed ? C.good : C.line });
    p.glow(-102, 124, 260, C.good, 0.4 * k.hit(merge, 1.2) + 0.1 * pressed);
    p.group({ x: -360, y: -30, scale: k.spring(look - 0.6) }, () => eye(p, k, 0, 0, 56, 0.9, k.keys([look, -0.7], [merge, 0.7])));
    pointer(p, k.keys([merge - 1.6, 260], [merge - 0.2, -80]), k.keys([merge - 1.6, 120], [merge - 0.2, 128]), (k.t - merge + 0.1) / 0.6, 1.4, k.go(merge - 1.8));
    burst(p, k, merge, -102, 124, { count: 40, color: C.good, speed: 480, seconds: 1.2 });
  });
}

/** Where the day is: the sun rises, the moon follows, and the sun is back at the end. */
function sky(p: Pen, k: Clock, end: number): void {
  const u = Math.min(1, k.t / end);
  const arc: number[] = [];
  for (let i = 0; i <= 40; i++) arc.push(-440 + i * 22, -166 - Math.sin((i / 40) * Math.PI) * 40);
  p.line(arc, C.line, 2.5);
  p.line(arc, C.warm, 2.5, 0.7, u);
  const [x, y] = [-440 + u * 880, -166 - Math.sin(u * Math.PI) * 40];
  const night = smooth((u - 0.42) / 0.1) * (1 - smooth((u - 0.82) / 0.1));
  p.glow(x, y, 90, night > 0.5 ? C.cool : C.warm, 0.4);
  p.dot(x, y, 14, C.warm, 1 - night);
  p.dot(x, y, 13, 0xdfe6f5, night);
  p.dot(x + 6, y - 4, 11, C.bg, night);
}

/** The status window, in the first draft and two better ones. */
function status(p: Pen, k: Clock, round: number, until: number, scale = 1): void {
  p.group({ scale }, () => {
    p.box(0, 0, 270, 176, { r: 12, fill: round === 0 ? C.floor : C.panel, edge: round === 2 ? C.agent : C.soft, edgeWidth: 2.4 });
    if (round === 0) {
      p.line([-112, -56, 40, -56], C.soft, 3, 1, until);
      p.line([-112, -20, 112, -20, 112, 60, -112, 60, -112, -20], C.soft, 2.4, 1, until);
      p.line([-112, -20, 112, 60], C.soft, 1.8, 0.6, until);
      return;
    }
    p.dot(-104, -58, 9, C.good, 0.6 + 0.4 * Math.sin(k.t * 4));
    p.box(-20, -58, 130, 12, { r: 6, fill: C.ink });
    for (let i = 0; i < 3; i++) {
      p.box(0, -16 + i * 34, 224, 22, { r: 7, fill: C.raised });
      p.box(-112 + (224 * (0.4 + 0.2 * i)) / 2, -16 + i * 34, 224 * (0.4 + 0.2 * i) * (round === 2 ? 1 : 0.6), 22, { r: 7, fill: round === 2 ? [C.agent, C.warm, C.good][i]! : C.dim });
    }
  });
}
