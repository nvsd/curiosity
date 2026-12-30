import { Dialog, Stack, Text } from "doomed";

const KEYS = [
  ["Play or pause", "Space"],
  ["Back or forward", "← →"],
  ["Other part", "↑ ↓"],
  ["Start this part again", "R"],
  ["Show the research", "T"],
  ["Go back", "Esc"],
] as const;

export function Shortcuts({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  return (
    <Dialog title="Shortcuts" open={isOpen} onDismiss={onClose}>
      <Stack gap="sm" width="fill">
        {KEYS.map(([what, key]) => (
          <Stack key={what} direction="row" spread align="center" width="fill">
            <Text>{what}</Text>
            <Text mono color="muted">
              {key}
            </Text>
          </Stack>
        ))}
      </Stack>
    </Dialog>
  );
}
