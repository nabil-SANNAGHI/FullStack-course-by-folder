// file: examples/4.4/lines.mts
import { Readable, Transform, Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { StringDecoder } from "node:string_decoder";

const MAX_LINE_CHARS = 1024;
const mode = process.argv[2] ?? "flush";

// Bytes in, one string per line out. It holds the unfinished last line.
function lines(): Transform {
  const decoder = new StringDecoder("utf8");
  let held = "";
  return new Transform({
    readableObjectMode: true,
    transform(chunk: Buffer, _encoding, callback) {
      held += mode === "tostring" ? chunk.toString() : decoder.write(chunk);
      const parts = held.split("\n");
      held = parts.pop() ?? ""; // the unfinished last line stays
      if (held.length > MAX_LINE_CHARS || parts.some((p) => p.length > MAX_LINE_CHARS)) {
        callback(new Error(`line longer than ${MAX_LINE_CHARS}`));
        return;
      }
      for (const part of parts) this.push(part);
      callback();
    },
    flush(callback) {
      held += decoder.end();
      if (mode !== "noflush" && held !== "") this.push(held);
      callback();
    },
  });
}

// Strings in, objects out: NDJSON parsing, one line per call.
const parse = new Transform({
  objectMode: true,
  transform(line: string, _encoding, callback) {
    callback(null, JSON.parse(line));
  },
});

const text = '{"id":1,"note":"€5"}\n{"id":2,"note":"x"}\n{"id":3,"note":"y"}';
const many = Array.from({ length: 200 }, (_, i) => `{"id":${i}}`).join("\n");
const bytes = Buffer.from(
  mode === "long" ? "x".repeat(2000) : mode === "many" ? many : text,
);
const cut = bytes.indexOf(0xe2) + 1; // inside the three bytes of the euro sign
const input = mode === "many"
  ? [bytes] // 200 short lines, over 2,000 characters, in one chunk
  : [bytes.subarray(0, cut), bytes.subarray(cut, cut + 1), bytes.subarray(cut + 1)];

const split = lines();
const rows: unknown[] = [];
const sink = new Writable({
  objectMode: true,
  write(row, _encoding, callback) {
    rows.push(row);
    callback();
  },
});

console.log(`mode ${mode}`);
try {
  await pipeline(Readable.from(input, { objectMode: false }), split, parse, sink);
  console.log("rows", mode === "many" ? rows.length : JSON.stringify(rows));
} catch (error) {
  console.log("failed:", (error as Error).message);
}
console.log(`split: writableObjectMode ${split.writableObjectMode}, ` +
  `readableObjectMode ${split.readableObjectMode}`);
console.log(`split marks: writable ${split.writableHighWaterMark}, ` +
  `readable ${split.readableHighWaterMark}`);
