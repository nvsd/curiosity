import { type Drawing, Press, Scroll, Stack, Surface, Text } from "doomed";

export interface BookChapterItem {
  id: string;
  number: number;
  title: string;
  summary: string;
  status: "outlined" | "researching" | "generating" | "ready" | "error";
  progress: string;
  error: string;
  doneCount: number;
  beatCount: number;
}

export interface BookViewProps {
  title: string;
  author: string;
  summary: string;
  characterBible: string;
  castImageUrl: string;
  thoughtLog: string;
  status: "researching" | "ready" | "error";
  progress: string;
  error: string;
  showThoughts: boolean;
  chapters: readonly BookChapterItem[];
  onBack: () => void;
  onToggleThoughts: () => void;
  onOpenChapter: (chapterId: string) => void;
}

const deckShadow = ({ width, height }: { width: number; height: number }): Drawing[] => [
  { box: true, x: 0, y: 0, width, height, radius: 22, color: "surface", shadow: "lg" },
  { box: true, x: 22, y: 1, width: Math.max(0, width - 44), height: 1, color: 0xffffff, alpha: 0.1 },
];

const barShadow = ({ width, height }: { width: number; height: number }): Drawing[] => [
  { box: true, x: 0, y: 0, width, height, radius: 14, color: "surface", shadow: "md" },
  { box: true, x: 14, y: 1, width: Math.max(0, width - 28), height: 1, color: 0xffffff, alpha: 0.1 },
];

const wellRim = ({ width, height }: { width: number; height: number }): Drawing[] => [
  { box: true, x: 0, y: 0, width, height, radius: 14, color: "surfaceLow" },
  { box: true, x: 14, y: Math.max(0, height - 1), width: Math.max(0, width - 28), height: 1, color: 0xffffff, alpha: 0.06 },
];

/** Teenage Engineering chapter sequencer & research readout deck with concentric geometry. */
export function BookView({
  title,
  author,
  summary,
  characterBible,
  castImageUrl,
  thoughtLog,
  status,
  progress,
  error,
  showThoughts,
  chapters,
  onBack,
  onToggleThoughts,
  onOpenChapter,
}: BookViewProps) {
  const revealingThoughts = showThoughts || (status === "researching" && thoughtLog.length > 0);
  const tailThought = thoughtLog.length > 900 ? `…${thoughtLog.slice(-900)}` : thoughtLog;

  return (
    <Stack gap={12} padding="md" height="fill" width="fill">
      {/* Elevated Top Control Strip: radius md (14) - padding (6) = sm (8) concentric keycaps */}
      <Surface label="Header bar" color="surface" radius="md" padding={6} border="strong" backdrop={barShadow} width="fill">
        <Stack direction="row" spread align="center" width="fill">
          <Stack direction="row" gap={10} align="center">
            <Press label="Back" variant="outline" onPress={onBack} />
            <Text size="xs" color="muted" mono>
              {author ? `${title.toUpperCase()} · ${author.toUpperCase()}` : title.toUpperCase()}
            </Text>
          </Stack>
          <Press
            label={showThoughts ? "Hide thinking" : "Thinking"}
            variant={showThoughts ? "solid" : "outline"}
            selected={showThoughts}
            onPress={onToggleThoughts}
          />
        </Stack>
      </Surface>

      <Scroll label={title} height="fill" width="fill">
        <Stack gap={14} padding={{ x: "none", y: "xs" }} align="center" width="fill">
          <Stack gap={14} width="fill" maxWidth={760}>
            {/* Elevated Book Module: radius lg (22) - padding (14) = sm (8) concentric portrait */}
            <Surface label="Book summary" color="surface" radius="lg" padding={14} border="strong" backdrop={deckShadow} width="fill">
              <Stack gap={12} width="fill">
                <Stack gap={4} width="fill">
                  <Stack direction="row" spread align="center">
                    <Text size="xs" color="accent" mono weight="bold">
                      {status === "researching" ? "● RESEARCHING" : status === "error" ? "● ERROR" : "● LOADED"}
                    </Text>
                    {chapters.length > 0 && (
                      <Text size="xs" color="muted" mono>
                        {`${String(chapters.length).padStart(2, "0")} CHAPTERS`}
                      </Text>
                    )}
                  </Stack>
                  <Text size="xl" role="heading">
                    {title}
                  </Text>
                  {summary && (
                    <Text size="sm" color="muted">
                      {summary}
                    </Text>
                  )}
                </Stack>
                {characterBible && (
                  <Text size="xs" color="muted" mono>
                    {`CONCEPTS // ${characterBible}`}
                  </Text>
                )}
                {error && (
                  <Text size="sm" color="danger" role="alert">
                    {error}
                  </Text>
                )}
              </Stack>
            </Surface>

            {/* Recessed OLED Thinking Monitor */}
            {revealingThoughts && (
              <Surface label="Model thinking" color="surfaceLow" radius="md" padding={14} border="default" backdrop={wellRim} width="fill">
                <Stack gap={6} width="fill">
                  <Text size="xs" color="accent" mono weight="bold">
                    {status === "researching" ? `● ${(progress || "THINKING…").toUpperCase()}` : "● NEON RESEARCH LOG"}
                  </Text>
                  <Text size="xs" color="muted" mono>
                    {tailThought || "Initializing Google Search…"}
                  </Text>
                </Stack>
              </Surface>
            )}

            {/* Elevated Chapter Sequencer Rack */}
            {chapters.length > 0 && (
              <Surface label="Chapters" color="surface" radius="lg" padding={14} border="default" backdrop={deckShadow} width="fill">
                <Stack gap={8} width="fill">
                  <Text size="xs" color="muted" mono>
                    CHAPTER INDEX
                  </Text>
                  <Stack divided width="fill">
                    {chapters.map((ch) => {
                      const statusTag =
                        ch.status === "error"
                          ? "● ERR"
                          : ch.status === "ready"
                            ? ch.doneCount > 0
                              ? `${ch.doneCount}/${ch.beatCount} DONE`
                              : "● READY"
                            : ch.status === "researching" || ch.status === "generating"
                              ? "● BUSY"
                              : "LOAD";
                      return (
                        <Press
                          key={ch.id}
                          label={`Chapter ${ch.number}: ${ch.title}`}
                          variant="ghost"
                          onPress={() => onOpenChapter(ch.id)}
                        >
                          <Stack direction="row" spread align="center" width="fill">
                            <Stack direction="row" gap={12} align="center" width="fill">
                              <Text size="xs" color="accent" mono weight="bold">
                                {String(ch.number).padStart(2, "0")}
                              </Text>
                              <Stack gap={2} width="fill">
                                <Text size="sm" color="text" weight="medium">
                                  {ch.title}
                                </Text>
                                {ch.summary && (
                                  <Text size="xs" color="muted">
                                    {ch.summary}
                                  </Text>
                                )}
                              </Stack>
                            </Stack>
                            <Text
                              size="xs"
                              mono
                              color={
                                ch.status === "error"
                                  ? "danger"
                                  : ch.status === "ready"
                                    ? "success"
                                    : ch.status === "researching" || ch.status === "generating"
                                      ? "warning"
                                      : "muted"
                              }
                            >
                              {statusTag}
                            </Text>
                          </Stack>
                        </Press>
                      );
                    })}
                  </Stack>
                </Stack>
              </Surface>
            )}
          </Stack>
        </Stack>
      </Scroll>
    </Stack>
  );
}
