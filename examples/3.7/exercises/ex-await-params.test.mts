// file: examples/3.7/exercises/ex-await-params.test.mts
// T=examples/3.7/exercises
// Your file:  node --import tsx --test $T/ex-await-params.test.mts
// Solution:   SOLUTION=1 node --import tsx --test $T/ex-await-params.test.mts
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

const solution = process.env["SOLUTION"] === "1";
const folder = solution ? "../solutions/ex-await-params" : "./broken/ex-await-params";
const here = new URL(".", import.meta.url).pathname;

type Handler = (
  request: Request,
  ctx: { params: Promise<{ id: string }> },
) => Promise<Response>;
const { GET } = (await import(`${folder}/route.ts`)) as { GET: Handler };

const ask = (id: string): Promise<Response> =>
  GET(new Request("http://t/api/items/" + id), { params: Promise.resolve({ id }) });

test("the route file passes tsc with no error", () => {
  const run = spawnSync("npx", ["tsc", "-p", `${here}${folder}`], { encoding: "utf8" });
  assert.equal(run.status, 0, run.stdout);
});

test("a known id gives 200 and the item", async () => {
  const res = await ask("1");
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { id: "1", name: "pen" });
});

test("an unknown id gives 404 in the one error shape", async () => {
  const res = await ask("7");
  assert.equal(res.status, 404);
  const body = (await res.json()) as { error: { code: string } };
  assert.equal(body.error.code, "not_found");
});
