import { app } from "doomed";
import { Institute } from "./institute";
import { instituteSync } from "./sync";

export default app({
  title: "Institute",
  sync: instituteSync,
  features: [Institute],
  view: () => <Institute />,
});
