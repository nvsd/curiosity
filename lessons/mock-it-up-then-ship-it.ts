import type { Lesson } from "./lesson";

export const mockItUpThenShipIt: Lesson = {
  id: "mock-it-up-then-ship-it",
  title: "Mock It Up, Then Ship It",
  summary: "React to a picture before anybody writes the real thing.",
  chapter: "Making",
  parts: [
    {
      title: "React to a picture",
      text: `This is \`zack.md|zack dot M D\`, as it was on the afternoon of December \`23|twenty-third\`. Zack had some feedback. That is enough to start with.

Claude made a mockup of a new homepage. A mockup is a picture or a clickable draft. You look at it before anybody writes the real thing.

Then Zack sent notes.

All the way up and down. Fine.

Excuse me.

Next. And next.

Each message is short. Each one is about something you can see.

You are allowed to dislike a mockup immediately. That part has not been automated.`,
      scene: "mock-it-up-then-ship-it/1",
    },
    {
      title: "Ok push it",
      text: `Zack kept going for the rest of the evening. The mockup was right, so now it gets built.

A skill is a set of saved instructions for one kind of task. The AI opens it when the task needs it.

Fifteen minutes later it was live. About eight hours after the first message.

It was almost two in the morning. Zack could have gone to bed. Zack had feelings about a legend.`,
      scene: "mock-it-up-then-ship-it/2",
    },
  ],
};
