// file: examples/4.9/child-events.mts
// spawn() events: a normal exit, an exit before stdio closes, a missing program.
import { spawn } from "node:child_process";

function watch(label: string, cmd: string, args: string[]): Promise<void> {
  return new Promise((resolve) => {
    const events: string[] = [];
    const child = spawn(cmd, args);
    const guard = setTimeout(() => child.kill("SIGKILL"), 10_000);
    child.on("spawn", () => events.push("spawn"));
    child.stdout.on("data", (chunk: Buffer) => events.push(`data ${chunk.length}`));
    child.on("error", (err: NodeJS.ErrnoException) => {
      events.push(`error ${err.code} pid ${child.pid}`);
    });
    child.on("exit", (code, signal) => events.push(`exit ${code} ${signal}`));
    child.on("close", (code, signal) => {
      clearTimeout(guard);
      events.push(`close ${code} ${signal}`);
      console.log(`${label}: ${events.join(", ")}`);
      resolve();
    });
  });
}

const node = process.execPath;
const late = "setTimeout(() => console.log('late'), 300)";
const parent = `require('node:child_process').spawn(process.execPath,
  ['-e', "${late}"], { stdio: 'inherit' }).unref()`;
await watch("prints, exits 3", node, ["-e", "console.log('hi'); process.exit(3)"]);
await watch("exits early    ", node, ["-e", parent]);
await watch("no such program", "no-such-binary-xyz", []);
