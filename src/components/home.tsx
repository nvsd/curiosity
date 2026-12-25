import { Input, Press, Scroll, Stack, Text } from "doomed";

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

function statusOf({ status, chapterCount }: HomeBook): string {
  if (status === "error") return "Failed";
  if (status === "researching") return "Researching…";
  return chapterCount === 1 ? "1 chapter" : `${chapterCount} chapters`;
}

/** One question, and what people asked before. */
export function Home({ query, books, onQuery, onGenerate, onOpen }: HomeProps) {
  return (
    <Scroll label="Institute" height="fill" width="fill">
      <Stack align="center" padding={{ x: "lg", top: 160, bottom: 64 }} width="fill">
        <Stack gap="xl" width="fill" maxWidth={600}>
          <Stack gap="md" width="fill">
            <Text size="xl" role="heading">
              What do you want to learn?
            </Text>
            <Stack direction="row" gap="sm" align="center" width="fill">
              <Stack width="fill">
                <Input label="A book or a topic" value={query} width="fill" onChange={onQuery} onSubmit={onGenerate} />
              </Stack>
              <Press label="Start" color="accent" disabled={query.trim().length === 0} onPress={onGenerate} />
            </Stack>
          </Stack>
          {books.length > 0 && (
            <Stack label="Library" divided width="fill">
              {books.map((book) => (
                <Press key={book.id} label={`${book.title}, ${statusOf(book)}`} variant="ghost" width="fill" padding={{ x: "none", y: "md" }} onPress={() => onOpen(book.id)}>
                  <Stack direction="row" spread align="center" width="fill">
                    <Stack gap="xs" width="fill">
                      <Text>{book.title}</Text>
                      {book.author && (
                        <Text size="sm" color="muted">
                          {book.author}
                        </Text>
                      )}
                    </Stack>
                    <Text size="sm" color={book.status === "error" ? "danger" : "muted"}>
                      {statusOf(book)}
                    </Text>
                  </Stack>
                </Press>
              ))}
            </Stack>
          )}
        </Stack>
      </Stack>
    </Scroll>
  );
}
