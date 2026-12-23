// file: examples/4.11/quiz/quiz.mts
// The 4.11.15 quiz: one line of output for each of the three run items. The child
// is bounded by a timer and killed by pid.
// Usage: env -u NODE_OPTIONS node examples/4.11/quiz/quiz.mts
import { spawn } from "node:child_process";
import { once } from "node:events";
import { constants } from "node:os";
import { setTimeout as sleep } from "node:timers/promises";

if (process.argv[2] === "child") {
  process.on("SIGINT", () => console.log("SIGINT seen"));
  setInterval(() => {}, 1_000);
  console.log("up");
}

if (process.argv[2] !== "child") {
  const child = spawn(process.execPath, [process.argv[1] ?? "", "child"], {
    stdio: ["ignore", "pipe", "inherit"],
  });
  const guard = setTimeout(() => process.kill(child.pid ?? 0, "SIGKILL"), 10_000);
  await once(child.stdout, "data");
  child.kill("SIGINT");
  await sleep(300);
  const alive = child.exitCode === null && child.signalCode === null;
  console.log(`1 alive 300 ms after SIGINT: ${alive}`);
  child.kill("SIGKILL");
  const [code, signal] = await once(child, "close");
  clearTimeout(guard);
  console.log(`1 after SIGKILL: code ${code}, signal ${signal}`);

  const status = (name: "SIGTERM" | "SIGINT" | "SIGKILL"): number =>
    128 + constants.signals[name];
  console.log("2 shell status:", status("SIGTERM"), status("SIGINT"), status("SIGKILL"));

  const graceMs = 20_000;
  const need = 5_000 + 5_000 + 10_000 + 5_000; // preStop, readiness, shutdown, margin
  console.log(`3 grace ${graceMs} ms, need more than ${need} ms:`,
    graceMs > need ? "ok" : "KILL LANDS MID-DRAIN");
}
