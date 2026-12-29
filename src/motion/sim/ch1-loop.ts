import { outcome } from "../kit/figure";
import { C, type Pen } from "../kit/pen";
import { type Clock, mix } from "../kit/time";

const LAPS = 4;
const PARTS = [
  { name: "Goal", about: "What people should get", said: 16, lost: 30.8, side: -1 },
  { name: "Product", about: "Where the agent tries it", said: 18.4, lost: 34.1, side: 1 },
  { name: "Verification", about: "How far off it still is", said: 21.3, lost: 36.1, side: -1 },
] as const;

/** A point on the way in. One lap goes past all three parts, and every lap is closer to the middle. */
function along(u: number): [number, number] {
  const angle = u * LAPS * Math.PI * 2 - Math.PI / 2;
  const far = 1 - u;
  return [Math.cos(angle) * 230 * far, 20 + Math.sin(angle) * 165 * far];
}

/** Ch 1.4: with a goal, the product and a way to verify, every pass lands closer to the outcome. */
export function outcomeLoop(p: Pen, k: Clock): void {
  const better = k.say("better", 4.5);
  const tries = k.say("tries", 20.2);
  const shows = k.say("shows", 22);
  const next = k.say("next", 25.6);
  const take = k.say("take", 26.6);
  const together = k.say("together", 39.4);
  const closer = k.say("closer", 41.5);

  const lap = 1 / LAPS;
  const until = k.keys([k.say("goal", 16), 0], [tries, lap / 3], [shows + 0.6, (lap * 2) / 3], [next + 0.6, lap], [together, lap], [closer + 1.2, 1]);
  const broken = k.during(take, together - 0.3, 0.6);
  const points: number[] = [];
  for (let i = 0; i <= 360; i++) points.push(...along((i / 360) * until));
  p.line(points, C.ink, 2.5, mix(1, 0.25, broken));
  const [x, y] = along(until);
  p.dot(x, y, 6, C.ink, k.go(k.say("goal", 16), 0.4) * (1 - broken) * (1 - k.go(closer + 0.9, 0.4)));
  outcome(p, 0, 20, k.go(closer + 1, 0.6), "", { a: k.go(k.time(0.3), 0.8) });

  PARTS.forEach(({ name, about, said, lost, side }, i) => {
    const angle = (i / 3) * Math.PI * 2 - Math.PI / 2;
    const [px, py] = [Math.cos(angle) * 230, 20 + Math.sin(angle) * 165];
    const missing = k.during(k.say(name, lost) - 0.3, k.say(name, lost) + 1.5, 0.4);
    const a = k.go(better - 0.4 + i * 0.35, 0.7) * mix(1, 0.15, missing);
    const align = side > 0 ? "start" : "end";
    p.dot(px, py, 8, C.ink, a);
    p.text(px + side * 24, py - 2, name, { size: 24, bold: true, align, a });
    p.text(px + side * 24, py + 27, about, { size: 17, color: C.soft, align, a: k.go(k.say(name, said) - 0.1, 0.6) * a });
  });
}
