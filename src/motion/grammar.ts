export type Tone = "accent" | "success" | "info" | "warning" | "danger" | "neutral";
export type Quadrant = "tl" | "tr" | "bl" | "br";

export interface FlowStep {
  label: string;
  sub?: string;
  metric?: string;
  tone?: Tone;
  enterOn?: string;
  focusOn?: string;
  rejectOn?: string;
}

export interface ContrastItem {
  text: string;
  enterOn?: string;
}

export interface ContrastSide {
  label: string;
  metric?: string;
  tone?: Tone;
  enterOn?: string;
  rejectOn?: string;
  items: ContrastItem[];
}

export interface BarItem {
  label: string;
  value: number;
  displayValue?: string;
  sub?: string;
  tone?: Tone;
  enterOn?: string;
  focusOn?: string;
}

export interface MatrixPoint {
  quadrant: Quadrant;
  label: string;
  sub?: string;
  metric?: string;
  tone?: Tone;
  enterOn?: string;
  focusOn?: string;
}

export interface StackLayer {
  label: string;
  sub?: string;
  metric?: string;
  tone?: Tone;
  enterOn?: string;
  focusOn?: string;
}

export interface TimelineStop {
  marker: string;
  label: string;
  sub?: string;
  tone?: Tone;
  enterOn?: string;
}

export interface FlowScene {
  kind: "flow";
  kicker?: string;
  steps: FlowStep[];
  loopLabel?: string;
}

export interface ContrastScene {
  kind: "contrast";
  kicker?: string;
  connector?: "vs" | "arrow";
  left: ContrastSide;
  right: ContrastSide;
}

export interface BarsScene {
  kind: "bars";
  kicker?: string;
  unit?: string;
  bars: BarItem[];
}

export interface MatrixScene {
  kind: "matrix";
  kicker?: string;
  xLow: string;
  xHigh: string;
  yLow: string;
  yHigh: string;
  points: MatrixPoint[];
  shiftFrom?: Quadrant;
  shiftTo?: Quadrant;
  shiftOn?: string;
}

export interface StackScene {
  kind: "stack";
  kicker?: string;
  direction?: "bottom-up" | "top-down";
  layers: StackLayer[];
}

export interface TimelineScene {
  kind: "timeline";
  kicker?: string;
  stops: TimelineStop[];
}

export type SimId =
  | "guardrail-bypass"
  | "test-vs-screen"
  | "wide-fanout"
  | "plan-pruning"
  | "model-router"
  | "mockup-morph"
  | "agent-doorway"
  | "film-harness"
  | "root-cause-tree"
  | "daily-retro"
  | "bwf-git-river"
  | "fg-coach-loop";

export interface SimScene {
  kind: "sim";
  id: SimId;
  kicker?: string;
  /** Named semantic moments mapped to exact spoken trigger words in `beat.text`. */
  cues?: Record<string, string>;
}

export type MotionScene = FlowScene | ContrastScene | BarsScene | MatrixScene | StackScene | TimelineScene | SimScene;

const VALID_KINDS = new Set(["flow", "contrast", "bars", "matrix", "stack", "timeline", "sim"]);
const VALID_SIMS = new Set<string>([
  "guardrail-bypass",
  "test-vs-screen",
  "wide-fanout",
  "plan-pruning",
  "model-router",
  "mockup-morph",
  "agent-doorway",
  "film-harness",
  "root-cause-tree",
  "daily-retro",
  "bwf-git-river",
  "fg-coach-loop",
]);

const str = (v: unknown, fb = ""): string => (typeof v === "string" ? v.trim() : fb);
const opt = (v: unknown): string | undefined => str(v) || undefined;
const tone = (v: unknown, fb: Tone = "neutral"): Tone =>
  v === "accent" || v === "success" || v === "info" || v === "warning" || v === "danger" || v === "neutral" ? v : fb;
const quad = (v: unknown, fb: Quadrant): Quadrant => (v === "tl" || v === "tr" || v === "bl" || v === "br" ? v : fb);

/** Parses and sanitizes a serialized MotionScene from `beat.layersJson`. Returns null for invalid/legacy payloads. */
export function parseMotionScene(rawJson: string): MotionScene | null {
  if (!rawJson || rawJson === "[]") return null;
  let raw: any;
  try {
    raw = JSON.parse(rawJson);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw) || !VALID_KINDS.has(raw.kind)) return null;
  const kicker = opt(raw.kicker);

  if (raw.kind === "sim") {
    const id = str(raw.id);
    if (!VALID_SIMS.has(id)) return null;
    const cues: Record<string, string> = {};
    if (raw.cues && typeof raw.cues === "object") {
      for (const [k, v] of Object.entries(raw.cues)) {
        if (typeof v === "string" && v.trim()) cues[k] = v.trim();
      }
    }
    return { kind: "sim", id: id as SimId, kicker, cues };
  }

  if (raw.kind === "flow") {
    const steps: FlowStep[] = Array.isArray(raw.steps)
      ? raw.steps.slice(0, 4).map((s: any, i: number) => ({
          label: str(s?.label, `Step ${i + 1}`),
          sub: opt(s?.sub),
          metric: opt(s?.metric),
          tone: tone(s?.tone, i === 0 ? "info" : "neutral"),
          enterOn: opt(s?.enterOn),
          focusOn: opt(s?.focusOn),
          rejectOn: opt(s?.rejectOn),
        }))
      : [];
    return steps.length >= 2 ? { kind: "flow", kicker, steps, loopLabel: opt(raw.loopLabel) } : null;
  }

  if (raw.kind === "contrast") {
    const parseSide = (side: any, fbLabel: string, fbTone: Tone): ContrastSide => ({
      label: str(side?.label, fbLabel),
      metric: opt(side?.metric),
      tone: tone(side?.tone, fbTone),
      enterOn: opt(side?.enterOn),
      rejectOn: opt(side?.rejectOn),
      items: Array.isArray(side?.items)
        ? side.items
            .slice(0, 3)
            .map((it: any) => ({ text: str(typeof it === "string" ? it : it?.text), enterOn: opt(it?.enterOn) }))
            .filter((it: ContrastItem) => it.text.length > 0)
        : [],
    });
    return {
      kind: "contrast",
      kicker,
      connector: raw.connector === "arrow" ? "arrow" : "vs",
      left: parseSide(raw.left, "Myth", "neutral"),
      right: parseSide(raw.right, "Reality", "accent"),
    };
  }

  if (raw.kind === "bars") {
    const bars: BarItem[] = Array.isArray(raw.bars)
      ? raw.bars.slice(0, 5).map((b: any, i: number) => ({
          label: str(b?.label, `Metric ${i + 1}`),
          value: typeof b?.value === "number" && Number.isFinite(b.value) ? Math.max(4, Math.min(100, b.value)) : 50,
          displayValue: opt(b?.displayValue),
          sub: opt(b?.sub),
          tone: tone(b?.tone, i === 0 ? "accent" : "neutral"),
          enterOn: opt(b?.enterOn),
          focusOn: opt(b?.focusOn),
        }))
      : [];
    return bars.length > 0 ? { kind: "bars", kicker, unit: opt(raw.unit), bars } : null;
  }

  if (raw.kind === "matrix") {
    const defaults: Quadrant[] = ["bl", "tr", "tl", "br"];
    const seen = new Set<string>();
    const points: MatrixPoint[] = Array.isArray(raw.points)
      ? raw.points.slice(0, 4).map((p: any, i: number) => {
          let q = quad(p?.quadrant, defaults[i % 4]!);
          if (seen.has(q)) q = defaults.find((d) => !seen.has(d)) ?? q;
          seen.add(q);
          return {
            quadrant: q,
            label: str(p?.label, `Point ${i + 1}`),
            sub: opt(p?.sub),
            metric: opt(p?.metric),
            tone: tone(p?.tone, q === "tr" ? "accent" : "neutral"),
            enterOn: opt(p?.enterOn),
            focusOn: opt(p?.focusOn),
          };
        })
      : [];
    return points.length > 0
      ? {
          kind: "matrix",
          kicker,
          xLow: str(raw.xLow, "LOW"),
          xHigh: str(raw.xHigh, "HIGH"),
          yLow: str(raw.yLow, "LOW"),
          yHigh: str(raw.yHigh, "HIGH"),
          points,
          shiftFrom: raw.shiftFrom ? quad(raw.shiftFrom, "bl") : undefined,
          shiftTo: raw.shiftTo ? quad(raw.shiftTo, "tr") : undefined,
          shiftOn: opt(raw.shiftOn),
        }
      : null;
  }

  if (raw.kind === "stack") {
    const layers: StackLayer[] = Array.isArray(raw.layers)
      ? raw.layers.slice(0, 4).map((l: any, i: number) => ({
          label: str(l?.label, `Layer ${i + 1}`),
          sub: opt(l?.sub),
          metric: opt(l?.metric),
          tone: tone(l?.tone, i === 0 ? "accent" : "neutral"),
          enterOn: opt(l?.enterOn),
          focusOn: opt(l?.focusOn),
        }))
      : [];
    return layers.length >= 2
      ? { kind: "stack", kicker, direction: raw.direction === "top-down" ? "top-down" : "bottom-up", layers }
      : null;
  }

  const stops: TimelineStop[] = Array.isArray(raw.stops)
    ? raw.stops.slice(0, 4).map((st: any, i: number) => ({
        marker: str(st?.marker, String(i + 1).padStart(2, "0")),
        label: str(st?.label, `Phase ${i + 1}`),
        sub: opt(st?.sub),
        tone: tone(st?.tone, i === 0 ? "accent" : "neutral"),
        enterOn: opt(st?.enterOn),
      }))
    : [];
  return stops.length >= 2 ? { kind: "timeline", kicker, stops } : null;
}
