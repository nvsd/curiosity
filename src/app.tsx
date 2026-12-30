import { app } from "doomed";
import { Institute } from "./institute";
import { instituteSync } from "./sync";

export default app({
  title: "Curiosity",
  sync: instituteSync,
  dropped: ["institute.showThoughts"],
  features: [Institute],
  view: () => <Institute />,
});
