import { curve, gate, item, outcome } from "../kit/figure";
import { C, type Pen } from "../kit/pen";
import { appWindow, lines, pointer, recording, shot, view, VIEWS } from "../kit/screen";
import { type Clock, mix } from "../kit/time";

const DOORS = [["Log in", "login", 18.1], ["OAuth", "OAuth", 19.7], ["Hidden state", "hidden", 21.1]] as const;
const TOOLS = [["CLI", "CLI", 36.8], ["MCP server", "MCP", 38.1], ["Plugins", "plugins", 40.6]] as const;
const STEPS = [["Log in", "log", 44.4], ["Open a view", "open", 45.5], ["Take a snapshot", "snapshot", 47.1], ["Check state", "check", 48.1]] as const;

/** Ch 4.1: an agent that can reach the running app can check its own work. */
export function agentDoorway(p: Pen, k: Clock): void {
  const setups = k.say("setups", 12.6);
  const slams = k.say("stops", 17.1);
  const tear = k.say("remove", 26.4);
  const walk = k.say("walk", 32.6);
  const build = k.say("build", 36.1);
  const loop = k.say("when", 43.5);

  // What serves the agent serves people too.
  p.group({ a: 1 - k.go(setups - 1, 0.7) }, () => {
    appWindow(p, 200, 0, 380, 260, "Your product", () => lines(p, -160, -70, [220, 280, 180, 250, 200], C.line, 32, 8));
    const agents = k.go(k.say("agent", 9.5) - 1.2, 0.8);
    [["People", -46, k.say("humans", 4.9) - 0.6, 1 - agents * 0.5], ["Agents", 46, k.say("agent", 9.5) - 1.2, 1]].forEach(([name, y, at, a]) => {
      p.text(-280, y as number, name as string, { size: 21, align: "end", a: k.go(at as number, 0.6) * (a as number) });
      p.line([-262, y as number, 4, y as number], C.ink, 2.5, a as number, k.go(at as number, 1.2));
    });
  });

  const scene = k.go(setups - 0.6, 0.8) * (1 - k.go(loop - 0.6, 0.7));
  const opened = k.go(tear, 1.2);
  p.group({ a: scene }, () => {
    const inside = k.go(walk + 1.2, 0.7);
    const tools = k.go(build - 0.4, 0.8);
    p.text(-440, -36, "Agent", { size: 19, align: "start", a: 1 - tools });
    DOORS.forEach(([name, word, near], i) => gate(p, -190 + i * 125, 0, 80, name, C.bad, k.go(k.say(word, near) - 0.3, 0.5) * mix(1, 0.3, opened) * (1 - tools), opened));
    p.line([-440, 0, 170, 0], C.ink, 2.5, 1 - tools, k.keys([k.say("writes", 14.2), 0.1], [slams + 0.4, 0.4], [walk - 0.4, 0.4], [walk + 1.6, 1]));
    p.text(-65, 112, "Waiting for a person", { size: 18, color: C.soft, a: k.during(k.say("human", 22.9), tear - 0.2, 0.5) });
    TOOLS.forEach(([name, word, near], i) => {
      const at = k.say(word, near);
      const y = -70 + i * 70;
      p.text(-140, y, name, { size: 20, align: "end", a: k.go(at - 0.3, 0.5) });
      p.line([-120, y, 170, y], C.ink, 2.5, 1, k.go(at - 0.1, 0.9));
    });
    appWindow(p, 320, 0, 300, 270, "Running app", () => p.group({ a: mix(0.25, 1, inside) }, () => view(p, 3, 250, 180)));
  });

  // The loop it can now do alone.
  p.group({ a: k.go(loop - 0.1, 0.7) }, () => {
    STEPS.forEach(([name, word, near], i) => {
      const on = k.go(k.say(word, near) - 0.2, 0.5);
      const x = -345 + i * 230;
      if (i > 0) p.line([x - 221, -90, x - 9, -90], C.dim, 2.5, 1, on);
      p.ring(x, -90, 8, C.dim, 2);
      p.dot(x, -90, 8, C.ink, on);
      p.text(x, -54, name, { size: 18, a: mix(0.45, 1, on) });
    });
    // Each pass gets closer, and the last one is right.
    const again = k.say("iterating", 50.6);
    const right = k.say("right", 52.2);
    p.text(-440, 82, "Passes", { size: 18, color: C.soft, align: "start", a: k.go(again - 0.6, 0.5) });
    for (let i = 0; i < 9; i++) {
      const at = mix(again - 0.3, right - 0.3, i / 9);
      p.line([-330 + i * 66, 82 - 60 * (1 - i / 9), -330 + i * 66, 82], C.soft, 4, 1, k.go(at, 0.35));
    }
    outcome(p, 290, 82, k.go(right - 0.1, 0.5), "Outcome", { side: "right", a: k.go(again - 0.6, 0.5) });
  });
}

const PARTS = [["Dev tooling", "tooling", 14.0], ["Agent instructions", "instructions", 14.6], ["Harnesses", "harnesses", 17.2], ["Capture scripts", "capturing", 19.7]] as const;

/** Ch 4.2: a script goes through the real app and records what is there. The proof goes with the commit. */
export function filmHarness(p: Pen, k: Clock): void {
  const film = k.say("film", 24.7);
  const glide = k.say("opens", 29.0);
  const snap = k.say("saves", 37.5);
  const strip = k.say("proof", 40.8);
  const prefer = k.say("prefer", 42.7);
  const attach = k.say("attach", 46.6);
  const point = k.say("point", 8.6);
  const own = k.say("own", 22.4);

  const intro = 1 - k.go(point - 0.8, 0.7);
  p.group({ a: intro }, () => {
    appWindow(p, 0, 0, 440, 290, "Your app", () => view(p, 0, 360, 210));
    recording(p, 240, 166, k.t - k.say("record", 3.5), k.go(k.say("record", 3.5) - 0.2, 0.6));
    pointer(p, k.keys([0, 120], [k.say("drive", 1.4) + 1, -30]), k.keys([0, 90], [k.say("drive", 1.4) + 1, 6]));
  });
  appWindow(p, 0, 0, 620, 310, "T3 Code on GitHub", () => {
    PARTS.forEach(([name, word, near], i) => {
      const lit = k.go(k.say(word, near) - 0.2);
      p.box(-170, -88 + i * 58, 240, 42, { r: 6, fill: C.raised, a: lit });
      p.text(-274, -88 + i * 58, name, { size: 18, align: "start", color: lit > 0.5 ? C.ink : C.soft });
    });
    for (let i = 0; i < 11; i++) lines(p, -10 + (i % 3) * 20, -110 + i * 21, [120 + ((i * 53) % 130)], C.line);
  }, { a: k.during(point - 0.2, own - 0.6, 0.7) });

  // The four views: visited once, then recorded one after the other.
  const run = k.go(own, 0.7) * (1 - k.go(prefer - 0.6, 0.6));
  const visits = [k.say("Chat", 30.2), k.say("Issues", 30.6) + 0.7, k.say("Changes", 32.2), k.say("Run", 33.1)];
  const shots = VIEWS.map((_, i) => mix(snap, strip, i / 3));
  const seen = k.t < k.say("clicks", 35.0) ? visits.findLastIndex((at) => k.t >= at) : Math.max(0, shots.findLastIndex((at) => k.t >= at - 0.5));
  const now = Math.max(0, seen);
  p.group({ a: run }, () => {
    const up = k.go(snap - 1, 0.9);
    VIEWS.forEach((name, i) => {
      const y = -118 + i * 46;
      p.box(-370, y, 180, 38, { r: 7, fill: C.raised, a: k.t > glide && now === i ? 1 : 0 });
      p.text(-444, y, name, { size: 18, align: "start", color: k.t > glide && now === i ? C.ink : C.soft, a: k.go(k.say("steps", 27.0) - 0.6 + i * 0.15) });
    });
    p.group({ x: 90, y: mix(0, -50, up), scale: mix(1, 0.78, up) }, () => {
      appWindow(p, 0, 0, 500, 320, VIEWS[now]!, () => view(p, now, 400, 236));
      recording(p, 268, 180, k.t - film, k.go(film, 0.6));
      const at = k.t < glide ? 0 : visits[now]!;
      pointer(p, -120 + now * 60, k.keys([film, 100], [glide, 40]), (k.t - at) / 0.6, k.go(film, 0.6) * (1 - up));
    });
    shots.forEach((at, i) => shot(p, -210 + i * 184, 148, 150, i, { a: k.go(at, 0.4), scale: mix(1.12, 1, k.go(at, 0.5)) }));
  });

  const choose = k.during(prefer - 0.1, attach - 0.5, 0.6);
  p.group({ a: choose }, () => {
    const videos = k.go(k.say("videos", 43.4) - 0.3, 0.6);
    const logs = k.go(k.say("logs", 44.4) - 0.2, 0.6);
    appWindow(p, -240, 0, 420, 270, "run.mp4", () => {
      view(p, 3, 340, 160);
      p.box(0, 104, 360, 4, { r: 2, fill: C.line });
      const u = ((k.t - prefer) / 3) % 1;
      p.box(-180 + 180 * u, 104, 360 * u, 4, { r: 2, fill: C.ink });
    }, { a: videos });
    appWindow(p, 240, 0, 420, 270, "run.log", () => {
      for (let i = 0; i < 14; i++) lines(p, -190, -102 + i * 16, [200 + ((i * 67) % 170)], C.line, 16, 4);
    }, { a: logs * 0.55 });
  });

  p.group({ a: k.go(attach - 0.1, 0.8) }, () => {
    p.text(-420, -146, "Commit", { size: 16, color: C.soft, align: "start" });
    p.text(-420, -112, "Show run detail in the sidebar", { size: 24, bold: true, align: "start" });
    VIEWS.forEach((name, i) => {
      const a = k.go(k.say("proof", 47.3) + i * 0.18, 0.5);
      shot(p, -321 + i * 214, -8, 198, i, { a });
      p.text(-416 + i * 214, 74, name, { size: 15, color: C.soft, align: "start", a });
    });
    const three = k.say("three", 52.7);
    outcome(p, -404, 134, k.go(k.say("outcome", 51.8) - 0.1, 0.6), "Outcome confirmed", { side: "right", a: k.go(k.say("reviewing", 50.4), 0.6) });
    item(p, 330, 134, "3 seconds", { size: 20, a: k.go(three - 0.2, 0.5) });
    p.line(curve(-170, 134, 316, 134), C.line, 2, 1, k.go(three - 0.6, 0.6));
  });
}
