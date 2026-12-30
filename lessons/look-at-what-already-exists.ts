import type { Lesson } from "./lesson";

export const lookAtWhatAlreadyExists: Lesson = {
  id: "look-at-what-already-exists",
  title: "Look at What Already Exists",
  summary: "Have the AI find real examples and sources, then open them yourself.",
  chapter: "Asking",
  parts: [
    {
      title: "Real apps first",
      text: `\`Shhh|Shush\` is Zack's Mac assistant. Part of it lives in the notch, and Zack wanted that part to be better.

Zack asked the AI to look around first.

Mobbin is a library of screens from real apps. The AI looked there first, and a proposal came back in about four minutes.

A design team would have needed a meeting.`,
      scene: "look-at-what-already-exists/1",
    },
    {
      title: "Open the source",
      text: `Here is a harder question. Zack wanted an AI that can judge a game.

(And what not like this.) Like what?

This one came back with a summary. It said that showing a model more video frames makes it invent more.

The summary was short and confident. You were going to believe it. So was I.

I'll move this.

This is the paper it cited. With more frames, most models got more right overall. One type of mistake became a larger share of the errors that were left. So the summary was too simple.

Have the AI find the sources. Then open them yourself, while that is still your job.`,
      scene: "look-at-what-already-exists/2",
    },
  ],
};
