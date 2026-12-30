// file: acme-orders/api-nest/test/scoped-variant.test.mts
// The Scope.REQUEST variant of the tenant (Section 5.6.5) against the real pipeline:
// it serves the same answers as the context of Lab A, and what it costs is counted,
// never timed. With the default scope the same enhancers do not boot.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Scope } from "@nestjs/common";
import { acme, globex } from "./tenant-helpers.mts";
import { bearer, startPipeline } from "./pipeline-helpers.mts";
import { built, chain, enhancers, resetCounts, seen } from "./scoped-fixture.mts";
import { ScopedController, UnrelatedController } from "./scoped-fixture.mts";

const limit = { timeout: 30_000 };

test("Scope.REQUEST knows the tenant and rebuilds what is above it", limit, async (t) => {
  resetCounts();
  const { top, providers } = chain(2);
  const { base } = await startPipeline(t, [ScopedController, UnrelatedController], 10_000,
    {}, [...providers, ...enhancers(Scope.REQUEST, top)]);
  assert.deepEqual(built, { tenant: 0, links: 0, guard: 0, interceptor: 0,
    controller: 0, unrelated: 0 }, "nothing request-scoped is built at boot");
  const answers: unknown[] = [];
  for (const who of [acme, globex, acme, globex]) {
    const res = await fetch(`${base}/scoped`, { headers: who });
    answers.push(await res.json());
    assert.equal((await fetch(`${base}/unrelated`, { headers: bearer })).status, 200);
  }
  assert.deepEqual(answers, [{ tenant: "t-acme" }, { tenant: "t-globex" },
    { tenant: "t-acme" }, { tenant: "t-globex" }]);
  assert.equal((await fetch(`${base}/scoped`)).status, 401, "no token, no tenant");
  const open = await fetch(`${base}/unrelated/open`); // a public route: no token
  assert.deepEqual([open.status, await open.json()], [200, { open: true }]);
  assert.deepEqual(seen, ["t-acme", "t-acme", "t-globex", "t-acme", "t-acme", "t-acme",
    "t-globex", "t-acme", undefined],
  "the scoped guard runs after BearerGuard: a tenant, and none on a public route");
  // ten requests: ten of the tenant, its two links, the guard and the interceptor;
  // a controller only for the requests that reach it
  assert.deepEqual(built, { tenant: 10, links: 20, guard: 10, interceptor: 10,
    controller: 5, unrelated: 5 });
});

test("the same enhancers with the default scope do not boot", limit, async (t) => {
  resetCounts();
  const { top, providers } = chain(0);
  await assert.rejects(
    startPipeline(t, [ScopedController], 10_000, {},
      [...providers, ...enhancers(Scope.DEFAULT, top)]),
    (error: unknown) => error instanceof Error
      && error.message.includes("depends on a request-scoped provider"),
  );
  assert.deepEqual([built.guard, seen], [0, []], "nothing was built, nothing ran");
});
