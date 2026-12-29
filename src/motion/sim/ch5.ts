import { item, outcome } from "../kit/figure";
import { C, type Pen } from "../kit/pen";
import { appWindow, lines } from "../kit/screen";
import { type Clock, mix } from "../kit/time";

const SPIKES = [-240, 20, 280];
const SLO = -60;
const FLOOR = 90;

/** Ch 5.1: the loudest error isn't the problem. One cause is behind all of them, and fixing it holds. */
export function rootCauseTree(p: Pen, k: Clock): void {
  const patch = k.say("patch", 7.0);
  const again = k.say("three", 16.6);
  const compound = k.say("compound", 23.7);
  const dive = k.say("dive", 32.7);
  const cause = k.say("root", 35.4);
  const trace = k.say("trace", 41.9);
  const fix = k.say("fix", 45.1);
  const flat = k.say("flattens", 48.6);
  const ask = k.say("ask", 51.2);
  const silent = k.say("silently", 54.5);

  const heights = [
    k.keys([k.time(1), 0], [k.say("loudest", 5.2), 190], [patch, 190], [patch + 1.2, 60], [again - 0.6, 60], [again + 0.4, 190], [k.say("first", 19.4), 190], [k.say("first", 19.4) + 1, 60], [compound, 60], [k.say("SLO", 26.1), 175], [fix + 1.4, 175], [flat + 0.4, 0]),
    k.keys([k.say("smaller", 10.3) - 1, 0], [k.say("smaller", 10.3), 66], [compound - 0.6, 90], [k.say("SLO", 26.1), 200], [fix + 1.4, 200], [flat + 0.6, 0]),
    k.keys([k.say("warnings", 10.8) - 1, 0], [k.say("warnings", 10.8), 52], [compound - 0.6, 84], [k.say("SLO", 26.1), 215], [fix + 1.4, 215], [flat + 0.8, 0]),
  ];
  const flagged = k.go(silent - 1, 0.8);
  const level = (x: number): number => {
    let y = FLOOR - 7 * Math.sin(x * 0.031 + k.t * 0.5) * Math.sin(x * 0.013) - 4 * Math.sin(x * 0.09);
    SPIKES.forEach((at, i) => (y -= heights[i]! * Math.exp(-(((x - at) / 38) ** 2))));
    return y - 36 * flagged * Math.exp(-(((x - 150) / 30) ** 2));
  };

  const down = k.go(dive, 1.4) * (1 - k.go(ask - 0.8, 1.2));
  p.group({ y: mix(0, -74, down), scale: mix(1, 0.76, down) }, () => {
    p.box(0, FLOOR + 32, 920, 1.2, { fill: C.line });
    p.line([-460, SLO, 460, SLO], C.bad, 1.8, 0.8);
    p.text(460, SLO - 16, "SLO", { size: 16, color: C.bad, align: "end" });
    const points: number[] = [];
    for (let x = -460; x <= 460; x += 5) points.push(x, level(x));
    p.line(points, C.ink, 2.6, 1, k.go(k.time(0.2), 1.6));
    // The time spent over the limit.
    const burn = k.go(k.say("SLO", 26.1) - 0.8, 0.8) * (1 - k.go(fix + 1.4, 1));
    SPIKES.forEach((at) => {
      const over: number[] = [];
      for (let x = at - 70; x <= at + 70; x += 5) over.push(x, Math.min(SLO, level(x)));
      p.shape(over, C.bad, burn * 0.4);
    });
    p.text(SPIKES[0]!, 146, "Patched", { size: 17, a: k.during(patch, dive - 0.4, 0.5) });
    for (const i of [1, 2]) p.text(SPIKES[i]!, 146, "Optional", { size: 17, color: C.soft, a: k.during(k.say("label", 11.5) + i * 0.3, dive - 0.4, 0.5) });
    p.text(150, FLOOR - 62, "Flagged", { size: 17, a: flagged });
  });

  // From the three symptoms to the cause they share.
  p.group({ a: down }, () => {
    const until = k.keys([dive + 0.4, 0], [cause, 0.55], [trace, 0.55], [k.say("shared", 43.2), 1]);
    SPIKES.forEach((x) => p.line([x * 0.76, 24, x * 0.76, 82, 15, 82, 15, 132], C.soft, 2.2, 1, until));
    outcome(p, 15, 150, k.go(fix + 0.2, 0.8), k.t > fix + 0.6 ? "Cause fixed" : "One shared cause", { side: "right", a: k.go(cause - 0.4, 0.6) });
  });
}

const CLEAN = [["Dead feature flags", "flags", 45.1], ["Stale queues", "queues", 46.2], ["Old repos", "repos", 47.2]] as const;

/** Ch 5.2: a few words steer the work, and a look at the last day makes the next one faster. */
export function dailyRetro(p: Pen, k: Clock): void {
  const treat = k.say("treat", 17.5);
  const quick = k.say("most", 4.2);
  const much = k.say("way", 10.8);
  const root = k.say("root", 14.0);

  p.group({ a: 1 - k.go(treat - 0.6, 0.7) }, () => {
    const ticket = 1 - k.go(quick - 0.6, 0.7);
    appWindow(p, 0, 0, 400, 270, "New ticket", () => {
      ["Summary", "Acceptance criteria", "Priority", "Estimate"].forEach((name, i) => {
        p.text(-176, -84 + i * 56, name, { size: 15, color: C.soft, align: "start" });
        p.box(0, -60 + i * 56, 352, 1.2, { fill: C.line });
      });
    }, { a: ticket });
    const voice = k.go(k.say("voice", 8.8) - 1.6, 0.7);
    for (let i = 0; i < 34; i++) {
      const loud = 5 + 20 * Math.abs(Math.sin(i * 1.7) * Math.sin(i * 0.6 + 1));
      p.box(-430 + i * 7, -110, 2.6, loud, { r: 1.3, fill: i / 34 < k.go(k.say("voice", 8.8) - 1.2, 2.4) ? C.ink : C.dim, a: voice });
    }
    p.text(-430, -24, "Way too much.", { size: 26, bold: true, align: "start", a: k.go(much - 0.1, 0.4) });
    p.text(-430, 50, "Root cause?", { size: 26, bold: true, align: "start", a: k.go(root - 0.1, 0.4) });
    const less = k.go(much + 0.7, 1);
    const told = k.go(root + 0.3, 0.7);
    appWindow(p, 210, 0, 480, 320, "Status", () => {
      p.group({ a: 1 - told }, () => {
        for (let i = 0; i < 20; i++) {
          const keeps = i === 6;
          const [x, y] = [-176 + (i % 5) * 88, -98 + Math.floor(i / 5) * 62];
          p.group({ x: keeps ? mix(x, 0, less) : x, y: keeps ? mix(y, 0, less) : y, scale: keeps ? mix(1, 2.4, less) : 1, a: keeps ? 1 : 1 - less }, () => {
            p.box(0, 0, 78, 52, { r: 5, fill: C.raised });
            lines(p, -28, -8, [44, 30], keeps ? C.soft : C.dim, 13, 4);
          });
        }
      });
      p.group({ a: told }, () => {
        item(p, -190, -40, "Retry the request", { size: 20, gone: k.go(root + 1.1, 0.6) });
        item(p, -190, 14, "Session expires too early", { size: 20, a: k.go(root + 1.5, 0.6) });
      });
    }, { a: k.go(quick, 0.8) });
  });

  const day = k.go(treat, 0.9);
  const watch = k.say("sweeps", 30.4);
  const spots = k.say("spots", 33.2);
  const merged = k.say("merged", 37.9);
  const main = k.say("main", 41.4);
  p.group({ x: -210, a: day }, () => {
    const swept = k.keys([watch - 0.4, 0], [spots, 0.7], [main, 0.7], [main + 1.4, 1]);
    const lost = 16;
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2 - Math.PI / 2;
      const off = i === lost ? 34 * k.go(k.time(22.7)) * (1 - k.go(main - 0.8, 0.9)) : 0;
      const passed = i / 24 < swept;
      const isOff = i === lost && k.t > spots && k.t < main;
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      p.line([c * (126 + off), s * (126 + off), c * (148 + off), s * (148 + off)], isOff ? C.bad : passed ? C.ink : C.dim, isOff ? 4 : 2.8, k.go(treat + i * 0.05, 0.4));
    }
    const hand = swept * Math.PI * 2 - Math.PI / 2;
    p.line([Math.cos(hand) * 20, Math.sin(hand) * 20, Math.cos(hand) * 112, Math.sin(hand) * 112], C.ink, 2.2, k.go(watch - 1, 0.6));
    ["24", "6", "12", "18"].forEach((hour, i) => p.text([0, 178, 0, -178][i]!, [-176, 0, 176, 0][i]!, hour, { size: 15, color: C.soft }));
  });
  p.group({ a: day }, () => {
    item(p, 60, -112, k.t > main - 0.2 ? "Lost change, back on main" : "One change never merged", { size: 21, a: k.go(merged - 0.6, 0.6) });
    CLEAN.forEach(([name, word, near], i) => {
      const at = k.say(word, near);
      item(p, 60, -48 + i * 46, name, { size: 21, a: k.go(k.say("prunes", 43.9) - 0.6 + i * 0.12), gone: k.go(at, 0.6) });
    });
    outcome(p, 76, 118, k.go(k.say("faster", 50.2), 0.6), "Tomorrow runs faster", { side: "right", a: k.go(k.say("tomorrow's", 48.6) - 0.2, 0.6) });
  });
}
