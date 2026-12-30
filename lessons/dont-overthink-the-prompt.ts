import type { Lesson } from "./lesson";

export const dontOverthinkThePrompt: Lesson = {
  id: "dont-overthink-the-prompt",
  title: "Don't Overthink the Prompt",
  summary: "A messy message with the outcome in it is good enough.",
  chapter: "Asking",
  parts: [
    {
      title: "The whole message",
      text: `This is the message that outcome came from.

It was spoken out loud. Nobody edited it. I'll play it.

Stop.

I'll go back.

No. That is what it says.

It repeats itself. It changes direction. One sentence stops in the middle and does not come back.`,
      scene: "dont-overthink-the-prompt/1",
    },
    {
      title: "The part that matters",
      text: `The AI can work with this.

People who know Zack have had years of practice. The AI had none.

This is the part that had to be there. The rest can stay.

So send the first version. Don't rewrite it until it reads well.

Don't add requirements to look thorough. The AI will build those too. It will not ask why.`,
      scene: "dont-overthink-the-prompt/2",
    },
  ],
};
