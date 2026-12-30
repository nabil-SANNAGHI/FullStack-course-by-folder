// file: examples/5.3/shutdown-signal.mts
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const child = fileURLToPath(new URL("./shutdown-child.mjs", import.meta.url));

function run(mode: string): Promise<void> {
  return new Promise((resolve) => {
    const stdio: ["ignore", "pipe", "inherit"] = ["ignore", "pipe", "inherit"];
    const proc = spawn(process.execPath, [child, mode], { stdio });
    let out = "";
    let signalled = false;
    const guard = setTimeout(() => proc.kill("SIGKILL"), 10_000);
    proc.stdout.setEncoding("utf8");
    proc.stdout.on("data", (chunk: string) => {
      out += chunk;
      if (!signalled && out.includes("ready")) {
        signalled = true;
        proc.kill("SIGTERM");
      }
    });
    proc.on("exit", (code, signal) => {
      clearTimeout(guard);
      console.log(`${mode}:`);
      for (const line of out.trim().split("\n")) console.log(`  ${line}`);
      console.log(`  exit: code ${String(code)}, signal ${String(signal)}`);
      resolve();
    });
  });
}

await run("with-hooks");
await run("no-hooks");
