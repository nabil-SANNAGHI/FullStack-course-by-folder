// file: acme-orders/server/test/body.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { HttpError, readBody, readJsonBody } from "../src/http/body.mts";
import type { BodySource } from "../src/http/body.mts";

// A hung wait fails its test after 30 s (nothing in this file keeps the process alive).
const limit = { timeout: 30_000 };

// A plain object, not a request: it counts how many chunks the reader asked for.
function fake(chunks: string[], headers: BodySource["headers"] = {}) {
  const state = { reads: 0 };
  const body: BodySource = {
    headers,
    async *[Symbol.asyncIterator]() {
      for (const chunk of chunks) {
        state.reads++;
        yield Buffer.from(chunk);
      }
    },
  };
  return { body, state };
}

const isTooLarge = (error: unknown): boolean =>
  error instanceof HttpError && error.status === 413 && error.code === "BODY_TOO_LARGE";

test("a body exactly at the limit is read whole", limit, async () => {
  const { body } = fake(["abcde", "fghij"]);
  assert.equal((await readBody(body, 10)).toString(), "abcdefghij");
});

test("a declared length exactly at the limit is accepted", limit, async () => {
  const { body } = fake(["abcdefghij"], { "content-length": "10" });
  assert.equal((await readBody(body, 10)).toString(), "abcdefghij");
});

test("one byte over the limit is 413", limit, async () => {
  const { body } = fake(["abcde", "fghijk"]);
  await assert.rejects(readBody(body, 10), isTooLarge);
});

test("a declared length over the limit is refused with zero reads", limit, async () => {
  const { body, state } = fake(["abc"], { "content-length": "11" });
  await assert.rejects(readBody(body, 10), isTooLarge);
  assert.equal(state.reads, 0);
});

test("bad JSON is 400 and good JSON parses", limit, async () => {
  await assert.rejects(
    readJsonBody(fake(["{nope"]).body, 100),
    (error) => error instanceof HttpError && error.status === 400,
  );
  assert.deepEqual(await readJsonBody(fake(['{"a":', "1}"]).body, 100), { a: 1 });
});
