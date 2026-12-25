export interface TraceStep {
  kind: "thought" | "search";
  /** What the model says it is doing, or what it searched for. */
  title: string;
  detail: string;
}

const SEARCH = "Searching: ";

/** Splits the model's running log into the steps that a person can follow. */
export function parseTrace(log: string): TraceStep[] {
  const steps: TraceStep[] = [];
  // Summaries can arrive without a line break before the next heading.
  for (const raw of log.replace(/(\*\*[^*\n]+\*\*)/g, "\n$1\n").split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith(SEARCH)) {
      for (const query of line.slice(SEARCH.length).split(" · ")) {
        if (query.trim()) steps.push({ kind: "search", title: query.trim(), detail: "" });
      }
      continue;
    }
    const heading = line.match(/^\*\*([^*]+)\*\*$/);
    if (heading) {
      steps.push({ kind: "thought", title: heading[1]!.trim(), detail: "" });
      continue;
    }
    const text = line.replace(/\*\*/g, "");
    const last = steps[steps.length - 1];
    if (last?.kind === "thought") last.detail = last.detail ? `${last.detail} ${text}` : text;
    else steps.push({ kind: "thought", title: "", detail: text });
  }
  return steps;
}

/** Research is on the screen while it runs, unless someone chose otherwise on this page. */
export function isTraceShown(trace: "auto" | "shown" | "hidden", status: string | undefined, hasLesson: boolean): boolean {
  if (trace !== "auto") return trace === "shown";
  return !hasLesson && (status === "researching" || status === "generating");
}
