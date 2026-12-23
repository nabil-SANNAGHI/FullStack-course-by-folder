// file: examples/4.11/pid1-app.mts
// Runs inside a container (Linux only: it reads /proc). Mode "handler" listens for
// SIGTERM, "none" does not, "zombie" orphans a child and counts zombies.
import { spawn } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

const mode = process.argv[2] ?? "none";
const first = readFileSync("/proc/1/cmdline", "utf8").split("\0").join(" ").trim();
console.log(`ready, PID 1 runs: ${first}`);

const zombies = (): number =>
  readdirSync("/proc").filter((name) => /^\d+$/.test(name)).filter((name) => {
    try {
      const stat = readFileSync(`/proc/${name}/stat`, "utf8");
      return stat.slice(stat.lastIndexOf(")") + 2, stat.lastIndexOf(")") + 3) === "Z";
    } catch {
      return false;
    }
  }).length;

if (mode === "zombie") {
  spawn("sh", ["-c", "sleep 0.3 &"], { stdio: "ignore" });
  await sleep(1500);
  console.log(`zombies: ${zombies()}`);
} else {
  if (mode === "handler") {
    process.on("SIGTERM", () => {
      console.log("got SIGTERM");
      process.exit(0);
    });
  }
  setInterval(() => undefined, 1000);
}
