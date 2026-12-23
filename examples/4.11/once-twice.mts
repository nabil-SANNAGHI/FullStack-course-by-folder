// file: examples/4.11/once-twice.mts
// Section 4.11.4: two `process.once("SIGTERM")` listeners, two signals. The parent
// sends SIGTERM twice, 200 ms apart, and prints how the child ended. The child is
// bounded by a timer and killed by pid.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";

if (process.argv[2] === "child") {
  let seen = 0;
  process.once("SIGTERM", () => console.log(`first listener, seen ${++seen}`));
  process.once("SIGTERM", () => console.log(`second listener, seen ${++seen}`));
  setInterval(() => {}, 1_000);
  console.log("up");
} else {
  const child = spawn(process.execPath, [process.argv[1] ?? "", "child"], {
    stdio: ["ignore", "inherit", "inherit"],
  });
  const guard = setTimeout(() => process.kill(child.pid ?? 0, "SIGKILL"), 10_000);
  await sleep(500); // the child prints "up" first
  child.kill("SIGTERM");
  await sleep(200);
  const ended = child.exitCode !== null || child.signalCode !== null;
  console.log(`after one signal: ended ${ended}`);
  child.kill("SIGTERM");
  const [code, signal] = await once(child, "close");
  clearTimeout(guard);
  console.log(`after two signals: exit code ${code}, signal ${signal}`);
}
