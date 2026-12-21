// file: examples/4.5/os.mts
// What does the machine say, and one SIGTERM cleanup. TMPDIR=/var/tmp node os.mts
import { availableParallelism, cpus, EOL, platform, tmpdir } from "node:os";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";

console.log("availableParallelism", availableParallelism(), "cpus", cpus().length);
console.log("EOL", JSON.stringify(EOL), "platform", platform(), "tmpdir", tmpdir());

const dir = mkdtempSync(join(tmpdir(), "acme-"));
process.once("SIGTERM", () => {
  rmSync(dir, { recursive: true }); // 4.11 owns real shutdown: one line here
  console.log("cleaned", !existsSync(dir));
});
process.kill(process.pid, "SIGTERM");
setTimeout(() => {}, 200); // keep the loop alive until the signal is delivered
