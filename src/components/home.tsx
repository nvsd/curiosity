import { type Drawing, Input, Press, Scroll, Stack, Surface, Text } from "doomed";

export interface HomeBook {
  id: string;
  title: string;
  author: string;
  chapterCount: number;
  status: "researching" | "ready" | "error";
  progress: string;
  error: string;
}

export interface HomeProps {
  query: string;
  books: readonly HomeBook[];
  onQuery: (value: string) => void;
  onGenerate: () => void;
  onOpen: (bookId: string) => void;
}

const deckElevation = ({ width, height }: { width: number; height: number }): Drawing[] => [
  { box: true, x: 0, y: 0, width, height, radius: 22, color: "surface", shadow: "lg" },
  { box: true, x: 22, y: 1, width: Math.max(0, width - 44), height: 1, color: 0xffffff, alpha: 0.1 },
];

const barElevation = ({ width, height }: { width: number; height: number }): Drawing[] => [
  { box: true, x: 0, y: 0, width, height, radius: 14, color: "surface", shadow: "md" },
  { box: true, x: 14, y: 1, width: Math.max(0, width - 28), height: 1, color: 0xffffff, alpha: 0.1 },
];

/** Teenage Engineering inspired hardware start deck with concentric 22->8 corners and tactile elevation. */
export function Home({ query, books, onQuery, onGenerate, onOpen }: HomeProps) {
  return (
    <Scroll label="Institute" height="fill" width="fill">
      <Stack gap="lg" padding="lg" align="center" justify="center" height="fill" width="fill">
        <Stack gap={16} width="fill" maxWidth={620}>
          {/* Elevated Hardware Top Plate: radius md (14) */}
          <Surface label="Unit header" color="surface" radius="md" padding={12} border="default" backdrop={barElevation} width="fill">
            <Stack direction="row" spread align="center" width="fill">
              <Stack direction="row" gap={10} align="center">
                <Text size="xs" color="accent" mono weight="bold">
                  ●
                </Text>
                <Text size="sm" role="heading" mono weight="bold">
                  OP-INSTITUTE
                </Text>
              </Stack>
              <Text size="xs" color="muted" mono>
                NEON · MOTION · VOICE
              </Text>
            </Stack>
          </Surface>

          {/* Elevated Input Deck: radius lg (22) - padding (14) = sm (8) concentric input & keycap */}
          <Surface label="Command deck" color="surface" radius="lg" padding={14} border="strong" backdrop={deckElevation} width="fill">
            <Stack gap={10} width="fill">
              <Text size="xs" color="muted" mono>
                LOAD BOOK OR TOPIC
              </Text>
              <Stack direction="row" gap={8} align="center" width="fill">
                <Stack width="fill">
                  <Input label="Give it a book or topic" value={query} onChange={onQuery} onSubmit={onGenerate} />
                </Stack>
                <Press label="RUN" color="accent" disabled={query.trim().length === 0} onPress={onGenerate} />
              </Stack>
            </Stack>
          </Surface>

          {/* Elevated Library Tape Rack: radius lg (22) - padding (14) = sm (8) concentric rows */}
          {books.length > 0 && (
            <Surface label="Tapes" color="surface" radius="lg" padding={14} border="default" backdrop={deckElevation} width="fill">
              <Stack gap={8} width="fill">
                <Stack direction="row" spread align="center" width="fill">
                  <Text size="xs" color="muted" mono>
                    LIBRARY
                  </Text>
                  <Text size="xs" color="muted" mono>
                    {String(books.length).padStart(2, "0")}
                  </Text>
                </Stack>
                <Stack divided width="fill">
                  {books.map((b, idx) => (
                    <Press key={b.id} label={b.title} variant="ghost" onPress={() => onOpen(b.id)}>
                      <Stack direction="row" spread align="center" width="fill">
                        <Stack direction="row" gap={12} align="center">
                          <Text size="xs" color="muted" mono>
                            {String(idx + 1).padStart(2, "0")}
                          </Text>
                          <Stack gap={2}>
                            <Text size="sm" color="text" weight="medium">
                              {b.title}
                            </Text>
                            {b.author && (
                              <Text size="xs" color="muted" mono>
                                {b.author.toUpperCase()}
                              </Text>
                            )}
                          </Stack>
                        </Stack>
                        <Text
                          size="xs"
                          mono
                          color={b.status === "error" ? "danger" : b.status === "ready" ? "success" : "warning"}
                        >
                          {b.status === "error"
                            ? "● ERR"
                            : b.status === "ready"
                              ? `● ${String(b.chapterCount).padStart(2, "0")} CH`
                              : "● BUSY"}
                        </Text>
                      </Stack>
                    </Press>
                  ))}
                </Stack>
              </Stack>
            </Surface>
          )}
        </Stack>
      </Stack>
    </Scroll>
  );
}
