import { Stack, Text } from "doomed";
import { parseTrace } from "../trace";

/** Long research goes on for hundreds of steps, and people follow the newest. */
const MOST_STEPS = 80;

export interface TraceProps {
  log: string;
  isLive: boolean;
}

/** What the model is thinking and searching for, newest at the bottom, so people can see where it's going. */
export function Trace({ log, isLive }: TraceProps) {
  const steps = parseTrace(log).slice(-MOST_STEPS);
  return (
    <Stack gap="md" padding={{ y: "md" }} width="fill">
      {steps.length === 0 && (
        <Text size="sm" color="muted" mono>
          {isLive ? "Starting the research" : "There’s no research to show."}
        </Text>
      )}
      {steps.map((step, i) =>
        step.kind === "search" ? (
          <Text key={i} size="sm" color="success" mono lineHeight={23}>
            {`Searched ${step.title}`}
          </Text>
        ) : (
          <Stack key={i} gap="xs" width="fill">
            {step.title && (
              <Text size="sm" mono weight="medium" lineHeight={23}>
                {step.title}
              </Text>
            )}
            {step.detail && (
              <Text size="sm" mono color={isLive && i === steps.length - 1 ? "text" : "muted"} lineHeight={23}>
                {step.detail}
              </Text>
            )}
          </Stack>
        ),
      )}
    </Stack>
  );
}
