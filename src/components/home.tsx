import { Input, Press, Scroll, Stack, Text } from "doomed";

export interface HomeCourse {
  id: string;
  title: string;
  chapterCount: number;
  status: "researching" | "ready" | "error";
  progress: string;
  error: string;
}

export interface HomeProps {
  query: string;
  courses: readonly HomeCourse[];
  onQuery: (value: string) => void;
  onGenerate: () => void;
  onOpen: (courseId: string) => void;
}

function statusOf({ status, chapterCount }: HomeCourse): string {
  if (status === "error") return "Failed";
  if (status === "researching") return "Researching…";
  return chapterCount === 1 ? "1 chapter" : `${chapterCount} chapters`;
}

/** One question, and what people asked before. */
export function Home({ query, courses, onQuery, onGenerate, onOpen }: HomeProps) {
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
                <Input label="Type or paste anything" value={query} width="fill" onChange={onQuery} onSubmit={onGenerate} />
              </Stack>
              <Press label="Start" color="accent" disabled={query.trim().length === 0} onPress={onGenerate} />
            </Stack>
          </Stack>
          {courses.length > 0 && (
            <Stack label="Library" divided width="fill">
              {courses.map((course) => (
                <Press key={course.id} label={`${course.title}, ${statusOf(course)}`} variant="ghost" width="fill" padding={{ x: "none", y: "md" }} onPress={() => onOpen(course.id)}>
                  <Stack direction="row" spread align="center" width="fill">
                    <Stack width="fill">
                      <Text>{course.title}</Text>
                    </Stack>
                    <Text size="sm" color={course.status === "error" ? "danger" : "muted"}>
                      {statusOf(course)}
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
