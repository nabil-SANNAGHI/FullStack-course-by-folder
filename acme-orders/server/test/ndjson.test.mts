// file: acme-orders/server/test/ndjson.test.mts
import assert from "node:assert/strict";
import { createReadStream } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { LineTooLongError, splitLines } from "../src/store/ndjson.mts";

// A hung stream fails its test after 30 s instead of hanging npm test.
const limit = { timeout: 30_000 };

async function collect(source: Readable, maxLineChars?: number): Promise<string[]> {
  const lines: string[] = [];
  const sink = async (rows: AsyncIterable<string>): Promise<void> => {
    for await (const line of rows) lines.push(line);
  };
  await pipeline(source, splitLines(maxLineChars), sink);
  return lines;
}

const fromPieces = (pieces: Uint8Array[]): Readable =>
  Readable.from(pieces, { objectMode: false });

test("a euro sign cut by a 64 KiB chunk comes through whole", limit, async () => {
  const folder = await mkdtemp(path.join(os.tmpdir(), "ndjson-"));
  try {
    // "a" x 65,535 puts the three bytes of the euro sign at bytes 65,535 to 65,537.
    const text = "a".repeat(65_535) + "€\n" + '{"id":2}';
    const file = path.join(folder, "rows.ndjson");
    await writeFile(file, text);
    const stream = createReadStream(file);
    assert.equal(stream.readableHighWaterMark, 65_536);
    assert.deepEqual(await collect(stream), text.split("\n"));
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});

test("any two-piece cut of the bytes gives the same lines", limit, async () => {
  const text = "a€\nbb\n\ncd";
  const bytes = Buffer.from(text);
  for (let cut = 0; cut <= bytes.length; cut++) {
    const pieces = [bytes.subarray(0, cut), bytes.subarray(cut)];
    assert.deepEqual(await collect(fromPieces(pieces)), text.split("\n"), `cut ${cut}`);
  }
  const singles = Array.from(bytes, (byte) => Buffer.from([byte]));
  assert.deepEqual(await collect(fromPieces(singles)), text.split("\n"));
});

test("CRLF loses its carriage return and a bare one stays", limit, async () => {
  assert.deepEqual(
    await collect(fromPieces([Buffer.from("a\r\nb\rc\r\n\r\nd")])),
    ["a", "b\rc", "", "d"],
  );
  const apart = [Buffer.from("a\r"), Buffer.from("\nb")]; // cut between \r and \n
  assert.deepEqual(await collect(fromPieces(apart)), ["a", "b"]);
});

test("the cap stops one long line, not many short ones", limit, async () => {
  const long = fromPieces([Buffer.from("x".repeat(11))]);
  await assert.rejects(collect(long, 10), LineTooLongError);
  const ended = fromPieces([Buffer.from("ok\n" + "x".repeat(11) + "\n")]);
  await assert.rejects(collect(ended, 10), LineTooLongError);
  assert.deepEqual(await collect(fromPieces([Buffer.from("x".repeat(10))]), 10), [
    "x".repeat(10),
  ]);
  const edge = [Buffer.from("x".repeat(10) + "\r"), Buffer.from("\n")];
  assert.deepEqual(await collect(fromPieces(edge), 10), ["x".repeat(10)]); // at the cap
  const many = Array.from({ length: 5_000 }, (_, i) => `r${i}`).join("\n");
  assert.equal((await collect(fromPieces([Buffer.from(many)]), 100)).length, 5_000);
});
