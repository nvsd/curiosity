import { type Node, Press, Stack, Text } from "doomed";

export interface BarProps {
  back: string;
  title?: string;
  isTraceShown: boolean;
  onBack: () => void;
  onToggleTrace: () => void;
  children?: Node;
}

/** The way back, and the switch for the research. Every page but the first has it. */
export function Bar({ back, title, isTraceShown, onBack, onToggleTrace, children }: BarProps) {
  return (
    <Stack direction="row" spread align="center" width="fill">
      <Stack direction="row" gap="sm" align="center" width="fill">
        <Press label={back} variant="ghost" compact onPress={onBack}>
          <Text size="sm" color="muted">{`‹ ${back}`}</Text>
        </Press>
        {title && (
          <Text size="sm" role="heading" truncate>
            {title}
          </Text>
        )}
      </Stack>
      <Stack direction="row" gap="xs" align="center">
        {children}
        <Press label={isTraceShown ? "Hide research" : "Show research"} variant="ghost" compact onPress={onToggleTrace}>
          <Text size="sm" color="muted">
            {isTraceShown ? "Hide research" : "Show research"}
          </Text>
        </Press>
      </Stack>
    </Stack>
  );
}
