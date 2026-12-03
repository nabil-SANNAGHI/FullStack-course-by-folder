// file: examples/1.6/solutions/ex-latest-search.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { createSearchBox } from "./ex-latest-search.mts";

interface Server {
  readonly search: (query: string) => Promise<string>;
  readonly answer: (query: string) => void; // the test decides when each answers
}

// A fake server: one deferred promise per query (Promise.withResolvers, 1.6.5)
function server(): Server {
  const pending = new Map<string, PromiseWithResolvers<string>>();
  return {
    search(query) {
      const deferred = Promise.withResolvers<string>();
      pending.set(query, deferred);
      return deferred.promise;
    },
    answer(query) {
      pending.get(query)?.resolve(`results for ${query}`);
    },
  };
}

test("newer answers first, older last: the newer results stay", async () => {
  const fake = server();
  const box = createSearchBox(fake.search);
  const mu = box.type("mu");
  const mug = box.type("mug");
  fake.answer("mug");
  await mug;
  fake.answer("mu");
  await mu;
  assert.equal(box.shown(), "results for mug");
});

test("older answers first: dropped, already out of date", async () => {
  const fake = server();
  const box = createSearchBox(fake.search);
  const mu = box.type("mu");
  const mug = box.type("mug");
  fake.answer("mu");
  await mu;
  assert.equal(box.shown(), "nothing yet");
  fake.answer("mug");
  await mug;
  assert.equal(box.shown(), "results for mug");
});
