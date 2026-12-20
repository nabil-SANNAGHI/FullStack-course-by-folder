// file: examples/4.2/modes.mts (the events one worker emits for each way it can end)
import { Worker } from "node:worker_threads";

function run(mode: string): Promise<string> {
  return new Promise((resolve) => {
    const seen: string[] = [];
    const url = new URL("./w-modes.mts", import.meta.url);
    const w = new Worker(url, { workerData: mode });
    w.on("online", () => seen.push("online"));
    w.on("message", () => seen.push("message"));
    w.on("error", (e: Error) => seen.push(`error ${e.name}: ${e.message}`));
    w.on("exit", (code) => {
      resolve(`${mode.padEnd(6)} ${seen.join(" | ")} | exit ${code}`);
    });
    if (mode === "spin") setTimeout(() => void w.terminate(), 100);
  });
}

for (const mode of ["ok", "throw", "reject", "exit3", "stack", "spin"]) {
  console.log(await run(mode));
}
