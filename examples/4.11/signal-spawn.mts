// file: examples/4.11/signal-spawn.mts
// Starts signal-child.mts, sends it a signal and prints what the parent is told.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("signal-child.mts", import.meta.url));

async function stop(mode: string, signal: NodeJS.Signals): Promise<void> {
  const child = spawn(process.execPath, [script, mode], {
    stdio: ["ignore", "pipe", "inherit"],
  });
  const guard = setTimeout(() => child.kill("SIGKILL"), 10_000);
  let output = "";
  let sent = false;
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk: string) => {
    output += chunk;
    if (!sent && output.includes("up\n")) {
      sent = true;
      child.kill(signal);
    }
  });
  const [code, ended] = await once(child, "close");
  clearTimeout(guard);
  console.log(`${mode} + ${signal}: code ${code}, signal ${ended}`);
  for (const line of output.trim().split("\n").slice(1)) console.log(`  ${line}`);
}

await stop("none", "SIGTERM");
await stop("none", "SIGINT");
await stop("none", "SIGKILL");
await stop("handler", "SIGTERM");
await stop("reraise", "SIGTERM");
