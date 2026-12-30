import type { SyncStorage } from "@doomed/sync/storage";
import { starterLibrary } from "../lessons";
import { isInCourse } from "../src/course";

interface Shelf {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
const KEY = "curiosity.done";

function readDone(shelf: Shelf | undefined): Set<string> {
  try {
    const saved: unknown = JSON.parse(shelf?.getItem(KEY) ?? "[]");
    return new Set(Array.isArray(saved) ? saved.filter((id) => typeof id === "string") : []);
  } catch {
    return new Set();
  }
}

/**
 * The lessons of the course, for a website without a server. They are in the page, and what someone has finished
 * stays in their own browser.
 */
export function siteLibrary(mediaUrl: string, shelf: Shelf | undefined): SyncStorage {
  const done = readDone(shelf);
  const nothing = () => {};
  return {
    load() {
      const { books, chapters, beats } = starterLibrary(mediaUrl);
      return {
        clientGroupId: "site",
        clientId: "site",
        nextMutationId: 1,
        cookie: null,
        scopesHash: null,
        schemaHash: null,
        lastSyncedAt: null,
        records: {
          books: books.filter(({ id }) => isInCourse(id)),
          chapters: chapters.filter(({ bookId }) => isInCourse(bookId)),
          beats: beats.filter(({ bookId }) => isInCourse(bookId)).map((beat) => ({ ...beat, done: done.has(beat.id) })),
        },
        outbox: [],
        rejections: [],
      };
    },
    enqueueMutation({ name, input }) {
      if (name !== "markBeatDone") return;
      const { id, done: isDone } = input as { id: string; done: boolean };
      if (isDone) done.add(id);
      else done.delete(id);
      try {
        shelf?.setItem(KEY, JSON.stringify([...done]));
      } catch {
        // Private windows can refuse. Then it's only remembered until the page closes.
      }
    },
    replaceMutation: nothing,
    commitPull: nothing,
    recordRejections: nothing,
    dismissRejection: nothing,
    // A page that opens in the middle of a lesson would have no sound, because nobody clicked yet. So it opens at the start.
    saveFeatureState: nothing,
    loadFeatureState: () => undefined,
    clearSyncData: nothing,
    close: nothing,
  };
}
