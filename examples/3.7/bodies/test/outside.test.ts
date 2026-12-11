// file: examples/3.7/bodies/test/outside.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { GET as readCookie } from "../src/outside/cookie-route";
import { GET as readTagged } from "../src/outside/tagged-route";

test("cookies() rejects outside a request", async () => {
  await assert.rejects(readCookie(), (error: Error) => {
    console.log(`cookies(): ${error.message.split(" Read")[0]}`);
    return true;
  });
});

test("cacheTag() throws outside Next.js", async () => {
  await assert.rejects(readTagged(), (error: Error) => {
    console.log(`cacheTag(): ${error.message}`);
    return true;
  });
});
