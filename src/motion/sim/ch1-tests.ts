import { check, item, outcome } from "../kit/figure";
import { C, type Pen } from "../kit/pen";
import { appWindow, button, pointer, recording } from "../kit/screen";
import { type Clock, mix } from "../kit/time";

const TESTS = ["auth", "session", "layout", "buttons", "feed", "perf", "scroll"];
const ORDERS = [["Order 1042", "Awaiting payment"], ["Order 1041", "Paid"], ["Order 1040", "Shipped"]] as const;

/** Ch 1.2: every test passes and the screen is broken. A recording of the real app shows it. */
export function testVsScreen(p: Pen, k: Clock): void {
  const ticks = k.say("passes", 4.2) - 1.6;
  const all = k.say("fourteen", 5.9);
  const massage = k.say("editing", 11.3);
  const look = k.say("actual", 13.7);
  const zero = k.say("zero", 25.9);
  const not = k.say("instead", 28.7) - 0.6;
  const film = k.say("films", 31.5);
  const fixed = k.say("fixed", 37.2);
  const proof = k.say("proof", 39.0);

  const aside = k.go(look - 0.6, 1.1);
  const leave = k.go(not + 0.4, 0.9);
  const counted = Math.round(mix(0, 14, k.go(ticks, all - ticks)));
  const none = k.during(zero - 0.2, not + 0.4, 0.5);
  appWindow(p, mix(0, -242, aside), 0, 430, 340, "Tests", () => {
    p.group({ a: 1 - none }, () => {
      TESTS.forEach((name, i) => {
        const at = mix(ticks, all, (i * 2) / 14);
        const y = -126 + i * 40;
        // One fails until the test is changed instead of the app.
        const isRed = i === 4 && k.t > massage - 1.2 && k.t < massage + 1;
        p.text(-168, y, name, { size: 15, mono: true, align: "start", color: k.t > at ? C.ink : C.soft });
        if (isRed) p.text(20, y, "test edited", { size: 14, color: C.bad, align: "end" });
        else check(p, -186, y, 13, k.go(at + 0.1, 0.3));
      });
      p.number(132, -16, String(counted), 60, C.ink);
      p.text(132, 40, "of 14 pass", { size: 16, color: C.soft });
    });
    p.number(0, -20, "0", 110, C.ink, 7, none);
    p.text(0, 66, "automated UI tests", { size: 17, color: C.soft, a: none });
  }, { a: 1 - leave });

  const fix = k.go(fixed - 0.2, 0.7);
  const over = k.go(proof - 0.3, 1);
  const x = mix(mix(700, 242, k.go(look - 0.6, 1.1)), mix(0, -200, over), leave);
  p.group({ x }, () => {
    orders(p, k, fix);
    const on = k.go(film, 0.6);
    recording(p, 236, 178, k.t - film, on * (1 - over));
    const found = k.say("catches", 34.1);
    pointer(p, k.keys([film, 180], [found - 0.6, 40]), k.keys([film, -90], [found - 0.6, 118]), (k.t - found + 0.5) / 0.6, on * (1 - fix));
    p.line([-122, 90, 122, 90, 122, 158, -122, 158, -122, 90], C.bad, 2.5, 1 - fix, k.go(found, 0.7));
  });

  // The recording goes with the change.
  p.group({ x: 250, a: over }, () => {
    p.text(-140, -84, "Commit", { size: 15, color: C.soft, align: "start" });
    p.text(-140, -52, "Fix order screen layout", { size: 20, bold: true, align: "start" });
    item(p, -140, -8, "proof.mp4", { mono: true, a: k.go(k.say("proof", 39.0) + 0.5, 0.5) });
    outcome(p, -124, 54, k.go(k.say("commit", 40.5) - 0.3, 0.5), "Order can be paid", { side: "right" });
  });
}

function orders(p: Pen, k: Clock, fix: number): void {
  const near = k.go(k.say("colliding", 16.8) - 0.3, 0.6) * (1 - fix);
  const broken = k.go(k.say("feed", 18.5), 0.7) * (1 - fix);
  appWindow(p, 0, 0, 430, 340, "Orders", () => {
    ORDERS.forEach(([name, state], i) => {
      const y = -112 + i * mix(58, 21, broken);
      p.box(broken * i * 14, y, 380, 46, { r: 7, fill: C.raised, a: mix(1, 0.6, broken) });
      p.text(-172 + broken * i * 14, y, name, { size: 16, align: "start" });
      p.text(172 + broken * i * 14, y, state, { size: 15, color: C.soft, align: "end" });
    });
    button(p, mix(-68, -22, near), 108, 124, "Submit", { main: true });
    button(p, mix(68, 26, near), 108 + near * 8, 124, "Cancel");
  });
}
