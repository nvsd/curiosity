import { Press, Stack, Text } from "doomed";
import type { SubtitleLine, TimedWord } from "../subtitles";

export interface SubtitlesProps {
  line: SubtitleLine | undefined;
  atMs: number;
  isLarge: boolean;
  /** What Space does now, when the lesson waits for people. */
  prompt: string | undefined;
  onPrompt: () => void;
}

/** Only the color changes while a word is spoken. Another weight would make the line move. */
function inkOf(word: TimedWord, next: TimedWord | undefined, atMs: number): "muted" | "accent" | "text" {
  if (atMs < word.start) return "muted";
  return atMs <= word.end + 80 && !(next && atMs >= next.start) ? "accent" : "text";
}

export function Subtitles({ line, atMs, isLarge, prompt, onPrompt }: SubtitlesProps) {
  if (prompt) {
    return (
      <Stack gap="sm" align="center" width="fill">
        <Press label={prompt} color="accent" onPress={onPrompt} />
        <Text size="xs" color="muted">
          or press Space
        </Text>
      </Stack>
    );
  }
  if (!line || line.words.length === 0) return null;
  return (
    <Stack align="center" width="fill">
      <Stack width="fill" maxWidth={isLarge ? 920 : 640}>
        <Text size={isLarge ? "xl" : "lg"} align="center" role="status">
          {line.words.map((word, i) => (
            <Text key={word.index} color={inkOf(word, line.words[i + 1], atMs)} weight={word.strong ? "bold" : undefined}>
              {i === line.words.length - 1 ? word.display : `${word.display} `}
            </Text>
          ))}
        </Text>
      </Stack>
    </Stack>
  );
}
