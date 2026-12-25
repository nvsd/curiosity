import { Press, Stack, Text } from "doomed";
import type { SubtitleLine, TimedWord } from "../subtitles";

export interface SubtitlesProps {
  line: SubtitleLine | undefined;
  atMs: number;
  isPlaying: boolean;
  isOver: boolean;
  hasNextBeat: boolean;
  onContinue: () => void;
}

function renderWord(word: TimedWord, atMs: number, isPlaying: boolean, isLast: boolean) {
  const isNow = atMs >= word.start && atMs <= word.end + 80;
  const isSpoken = atMs > word.end + 80;
  const spacer = isLast ? "" : " ";

  if (isNow) {
    return (
      <Text key={word.index} color="text" weight="bold">
        {`${word.display}${spacer}`}
      </Text>
    );
  }
  if (isSpoken || !isPlaying) {
    return (
      <Text key={word.index} color="text" weight={word.strong ? "bold" : undefined}>
        {`${word.display}${spacer}`}
      </Text>
    );
  }
  return (
    <Text key={word.index} color="muted">
      {`${word.display}${spacer}`}
    </Text>
  );
}

/** Clean floating cinema subtitles seated directly beneath the OLED viewport inside the hardware deck. */
export function Subtitles({ line, atMs, isPlaying, isOver, hasNextBeat, onContinue }: SubtitlesProps) {
  if (isOver) {
    return (
      <Stack align="center" padding={{ x: "sm", y: "xs" }} width="fill">
        <Press label={hasNextBeat ? "NEXT PART  [SPACE]" : "FINISH  [SPACE]"} variant="outline" onPress={onContinue} />
      </Stack>
    );
  }

  return (
    <Stack align="center" padding={{ x: "sm", y: "xs" }} width="fill">
      {line && line.words.length > 0 ? (
        <Text size="lg" role="status">
          {line.words.map((w, idx) => renderWord(w, atMs, isPlaying, idx === line.words.length - 1))}
        </Text>
      ) : (
        <Text size="sm" color="muted" mono>
          PRESS SPACE TO PLAY
        </Text>
      )}
    </Stack>
  );
}
