// file: examples/4.5/pipeline-source.mts
// Usage: node pipeline-source.mts value|function
// A later stage fails while the first argument of pipeline() is a stream (value) or a
// function that returns a stream (function). Prints what settled, or nothing at all.
import { createReadStream } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

const mode = process.argv[2];
if (mode !== "value" && mode !== "function") throw new Error("value|function");

const dir = await mkdtemp(path.join(os.tmpdir(), "psrc-"));
try {
  const file = path.join(dir, "rows.txt");
  await writeFile(file, "a\nb\n");
  const pass = new Transform({
    transform(chunk, _encoding, callback) {
      callback(null, chunk);
    },
  });
  const consume = async (rows: AsyncIterable<Buffer>): Promise<void> => {
    for await (const _row of rows) throw new Error("bad row");
  };
  const source = mode === "value" ? createReadStream(file) : () => createReadStream(file);
  try {
    await pipeline(source, pass, consume);
  } catch (error) {
    console.log(`${mode}: rejected with ${(error as Error).message}`);
  }
  console.log(`${mode}: after pipeline`);
} finally {
  await rm(dir, { recursive: true, force: true });
}
