interface Page {
  createElement(tag: string): unknown;
  addEventListener(type: string, listener: () => void, capture: boolean): void;
}

/** More than all parts of the course, because they can play one after another without a click. */
const READY = 32;

/**
 * An iPhone only plays a sound that a tap started, and every part of a lesson has its own. So each tap makes some
 * sounds ready (that is what `load()` does), and the parts use those.
 */
export function readySounds(page: Page): void {
  const make = page.createElement.bind(page);
  const ready: { load(): void }[] = [];
  const fill = () => {
    while (ready.length < READY) {
      const audio = make("audio") as { load(): void };
      audio.load();
      ready.push(audio);
    }
  };
  for (const type of ["touchend", "click", "keydown"]) page.addEventListener(type, fill, true);
  page.createElement = (tag) => (tag === "audio" && ready.length > 0 ? ready.shift() : make(tag));
}
