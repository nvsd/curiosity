// Starts everything: the server, and then the app in a window or in the browser. Ctrl+C or closing the app ends both.
//
//   bun start      the app
//   bun run web    the website, at http://localhost:3100

const isWeb = process.argv[2] === "web";
const SERVER = "http://localhost:4200";

const isUp = (): Promise<boolean> => fetch(`${SERVER}/media/`, { signal: AbortSignal.timeout(500) }).then(() => true, () => false);
const run = (...command: string[]) => Bun.spawn(command, { cwd: import.meta.dir, stdio: ["inherit", "inherit", "inherit"] });

// One that already runs is used as it is, and stays.
const server = (await isUp()) ? undefined : run("bun", "api-server.ts");
const stop = () => server?.kill();
process.on("exit", stop);
let app: Bun.Subprocess | undefined;
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => (app ? app.kill() : process.exit(1)));
for (let tries = 0; server && !(await isUp()); tries++) {
  if (server.exitCode !== null || tries > 150) {
    console.error("The server didn't start. What it says is above.");
    process.exit(1);
  }
  await Bun.sleep(200);
}

const doomed = "node_modules/doomed/bin/doomed.ts";
app = isWeb ? run("bun", doomed, "web", "--serve", "--port", "3100") : run("bun", doomed, "start");
process.exitCode = await app.exited;
stop();
