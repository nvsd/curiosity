import type { Lesson } from "./lesson";

export const oneThingPerTest: Lesson = {
  id: "one-thing-per-test",
  title: "One Thing Per Test",
  summary: "Measure, change one thing, and measure again.",
  chapter: "Making",
  parts: [
    {
      title: "Doing nothing, properly",
      text: `Doomed is Zack's framework for Mac apps. This is how much of the processor it used while doing nothing.

It kept checking whether there was any work. It takes after Zack.

One thing was changed. The app now sleeps until something happens.

Like this.

There. Nothing happened, so I did nothing. It is harder than it looks.`,
      scene: "one-thing-per-test/1",
    },
    {
      title: "Measure it again",
      text: `Then it was measured again, the same way. It also answered a click sooner.

Measure. Change one thing. Measure again.

If you change three things and it gets faster, you may announce it. You may not explain it.

This is for a specific feature request, a performance problem or a bug.

Don't build a whole application this way. You will get worse results, very carefully.`,
      scene: "one-thing-per-test/2",
    },
  ],
};
