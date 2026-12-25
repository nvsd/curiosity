import { Icon, Scroll, Stack, Text } from "doomed";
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
    <Scroll label="Research" height="fill" width="fill" stickToBottom>
      <Stack gap="md" padding={{ y: "sm" }} width="fill">
        {steps.length === 0 && (
          <Text size="sm" color="muted">
            {isLive ? "Starting the research…" : "There is no research to show."}
          </Text>
        )}
        {steps.map((step, i) =>
          step.kind === "search" ? (
            <Stack key={i} direction="row" gap="sm" align="center" width="fill">
              <Icon name="search" size={12} color="muted" label="Searched for" />
              <Stack width="fill">
                <Text size="sm" color="info">
                  {step.title}
                </Text>
              </Stack>
            </Stack>
          ) : (
            <Stack key={i} gap="xs" width="fill">
              {step.title && (
                <Text size="sm" weight="medium">
                  {step.title}
                </Text>
              )}
              {step.detail && (
                <Text size="sm" color={isLive && i === steps.length - 1 ? "text" : "muted"} lineHeight={21}>
                  {step.detail}
                </Text>
              )}
            </Stack>
          ),
        )}
      </Stack>
    </Scroll>
  );
}
