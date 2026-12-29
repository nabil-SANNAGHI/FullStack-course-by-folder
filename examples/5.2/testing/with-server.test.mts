// file: examples/5.2/testing/with-server.test.mts
// Level 3: the whole app on port 0, called with fetch. Each test builds its own app over
// its own fake repository (Section 5.2.7), so no test sees another's data.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createApp } from "../compose/create-app.mts";
import { memoryRepository } from "../compose/repository.mts";
import { withApp } from "./with-app.mts";

const json = { "content-type": "application/json" };

test("a bad body is 400 INVALID_ORDER", async (t) => {
  const url = await withApp(t, createApp({ repository: memoryRepository() }));
  const res = await fetch(`${url}/orders`, {
    method: "POST", headers: json, body: JSON.stringify({ ref: "", qty: 1.5 }),
  });
  assert.equal(res.status, 400);
  const body = (await res.json()) as { error: { code: string } };
  assert.equal(body.error.code, "INVALID_ORDER");
});

test("broken JSON is 400 BAD_JSON: the body parser ran", async (t) => {
  const url = await withApp(t, createApp({ repository: memoryRepository() }));
  const res = await fetch(`${url}/orders`, { method: "POST", headers: json, body: "{" });
  assert.equal(res.status, 400);
  const error = { code: "BAD_JSON", message: "bad JSON" };
  assert.deepEqual(await res.json(), { error });
});

test("a placed order can be read back; another is 404", async (t) => {
  const url = await withApp(t, createApp({ repository: memoryRepository() }));
  const placed = await fetch(`${url}/orders`, {
    method: "POST", headers: json, body: JSON.stringify({ ref: "A-1", qty: 2 }),
  });
  assert.equal(placed.status, 201);
  const read = await fetch(`${url}/orders/A-1`);
  assert.deepEqual(await read.json(), { ref: "A-1", qty: 2 });
  assert.equal((await fetch(`${url}/orders/B-9`)).status, 404);
});
