// file: examples/4.5/epipe.mts
// Keep writing 64 KiB lines after the reader (head -1) has gone:
// node epipe.mts console | write | handler [paced]
import { setTimeout as sleep } from "node:timers/promises";

const mode = process.argv[2] ?? "console";
const paced = process.argv[3] === "paced"; // wait 20 ms between writes
const line = "x".repeat(65_535) + "\n";
if (mode === "handler") {
  process.stdout.on("error", (error: NodeJS.ErrnoException) => {
    if (error.code === "EPIPE") process.exit(0); // the reader left: not a failure
    throw error;
  });
}
for (let i = 0; i < 160; i++) {
  if (mode === "console") console.log(line);
  else process.stdout.write(line);
  if (paced) await sleep(20);
}
