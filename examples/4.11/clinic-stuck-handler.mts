// file: examples/4.11/clinic-stuck-handler.mts
// Clinic case 5 (Section 4.11.13): a SIGTERM handler that logs and never exits, then the
// fix. The parent signals each child once and looks 500 ms later; a child still alive
// is ended with SIGKILL, as `docker stop` ends it at the deadline.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";

const mode = process.argv[2] ?? "";
if (mode === "broken" || mode === "fixed") {
  const timer = setInterval(() => {}, 1_000); // stands in for a server or a pool
  process.once("SIGTERM", () => {
    console.log("SIGTERM seen, stopping");
    if (mode === "fixed") clearInterval(timer); // nothing is left: the loop empties
  });
  console.log("up");
} else {
  for (const kind of ["broken", "fixed"]) {
    const child = spawn(process.execPath, [process.argv[1] ?? "", kind], {
      stdio: ["ignore", "inherit", "inherit"],
    });
    const closed = once(child, "close");
    const guard = setTimeout(() => process.kill(child.pid ?? 0, "SIGKILL"), 10_000);
    await sleep(500);
    console.log(`${kind}: sending SIGTERM`);
    child.kill("SIGTERM");
    await sleep(500);
    const alive = child.exitCode === null && child.signalCode === null;
    console.log(`${kind}: alive 500 ms later: ${alive}`);
    if (alive) child.kill("SIGKILL");
    const [code, signal] = await closed;
    clearTimeout(guard);
    console.log(`${kind}: exit code ${code}, signal ${signal}`);
  }
}
