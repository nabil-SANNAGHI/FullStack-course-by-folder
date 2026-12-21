// file: examples/4.5/missing-file.mts
// createReadStream on a missing file: the failure arrives later, on the stream.
// Modes: bare (no handler), attached (handler in the same tick), pipeline.
import { createReadStream } from "node:fs";
import { Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { setTimeout as sleep } from "node:timers/promises";

const mode = process.argv[2] ?? "bare";
const missing = "/nonexistent/orders.ndjson";
const sink = new Writable({ write: (_chunk, _encoding, done) => done() });

if (mode === "attached") {
  const stream = createReadStream(missing);
  stream.on("error", (error: NodeJS.ErrnoException) => {
    console.log(`error event: ${error.code} ${error.syscall}`);
  });
} else if (mode === "pipeline") {
  try {
    await pipeline(createReadStream(missing), sink);
  } catch (error) {
    console.log(`pipeline rejected: ${(error as NodeJS.ErrnoException).code}`);
  }
} else {
  createReadStream(missing);
  console.log("created");
  await sleep(100);
}
console.log("done");
