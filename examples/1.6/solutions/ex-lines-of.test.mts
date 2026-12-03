// file: examples/1.6/solutions/ex-lines-of.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { linesOf } from "./ex-lines-of.mts";

interface Upload {
  readonly chunks: AsyncGenerator<string, void, undefined>;
  readonly pulled: () => number; // pieces handed out so far
}

// A fake upload: hands out one piece per pull, each after an await
function upload(pieces: readonly string[]): Upload {
  let pulled = 0;
  async function* chunks(): AsyncGenerator<string, void, undefined> {
    for (const piece of pieces) {
      await null; // stands in for the network
      pulled += 1;
      yield piece;
    }
  }
  return { chunks: chunks(), pulled: () => pulled };
}

async function collect(lines: AsyncIterable<string>): Promise<string[]> {
  const all: string[] = [];
  for await (const line of lines) all.push(line);
  return all;
}

test("lines cut anywhere are joined again", async () => {
  const source = upload(["id,total\nA-1,10", "00\nA-2,", "500\n"]);
  assert.deepEqual(await collect(linesOf(source.chunks)), [
    "id,total", "A-1,1000", "A-2,500",
  ]);
});

test("a last line without a newline is still yielded", async () => {
  const source = upload(["A-1,5", "0\nA-2,7"]);
  assert.deepEqual(await collect(linesOf(source.chunks)), ["A-1,50", "A-2,7"]);
});

test("break after the header pulls only the first piece", async () => {
  const source = upload(["id,total\nA-1,10", "00\nA-2,", "500\n"]);
  for await (const line of linesOf(source.chunks)) {
    assert.equal(line, "id,total");
    break;
  }
  assert.equal(source.pulled(), 1); // the other two pieces were never requested
});
