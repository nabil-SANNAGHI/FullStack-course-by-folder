// file: acme-orders/api-nest/test/health-details.test.mts
import assert from "node:assert/strict";
import { rm } from "node:fs/promises";
import { test } from "node:test";
import type { HealthCheckService } from "@nestjs/terminus";
import {
  HealthDetailsController,
} from "../src/observability/health-details.controller.mts";
import type { ReadinessIndicator } from "../src/observability/readiness.indicator.mts";
import { shopper, staff, startHosted } from "./hosted-helpers.mts";

const limit = { timeout: 30_000 };

test("staff get Terminus's body: ok, readiness up", limit, async (t) => {
  const { url } = await startHosted(t);
  const res = await fetch(`${url}/health/details`, { headers: staff });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"),
    "no-cache, no-store, must-revalidate");
  assert.deepEqual(await res.json(), {
    status: "ok",
    info: { readiness: { status: "up", state: "ready" } },
    error: {},
    details: { readiness: { status: "up", state: "ready" } },
  });
});

test("no token is 401, a shopper is 403, a wrong method is 405", limit, async (t) => {
  const { url } = await startHosted(t);
  assert.equal((await fetch(`${url}/health/details`)).status, 401);
  assert.equal((await fetch(`${url}/health/details`, { headers: shopper })).status, 403);
  const post = await fetch(`${url}/health/details`, { method: "POST", headers: staff });
  assert.equal(post.status, 405);
  assert.equal(post.headers.get("allow"), "GET");
});

test("draining: /readyz and the details route say the same thing", limit, async (t) => {
  const { url, app } = await startHosted(t);
  app.health.markDraining();
  const ready = await fetch(`${url}/readyz`);
  const details = await fetch(`${url}/health/details`, { headers: staff });
  assert.equal(ready.status, 503);
  assert.equal(details.status, 503);
  const body = (await details.json()) as
    { status: string; error: Record<string, unknown> };
  assert.equal(body.status, "error");
  assert.deepEqual(body.error["readiness"],
    { status: "down", state: "draining", reasons: ["draining"] });
  assert.deepEqual(((await ready.json()) as { reasons: string[] }).reasons, ["draining"]);
});

test("a failing readiness check is named by both routes", limit, async (t) => {
  const { url, dir } = await startHosted(t);
  await rm(dir, { recursive: true, force: true }); // the data directory is gone
  const ready = (await (await fetch(`${url}/readyz`)).json()) as { reasons: string[] };
  const res = await fetch(`${url}/health/details`, { headers: staff });
  const body = (await res.json()) as { error: { readiness: { reasons: string[] } } };
  assert.equal(res.status, 503);
  assert.deepEqual(ready.reasons, ["data directory"]);
  assert.deepEqual(body.error.readiness.reasons, ["data directory"]);
});

test("a host that never attached the Health is 'starting'", limit, async (t) => {
  const { url } = await startHosted(t, {}, { attach: false });
  const res = await fetch(`${url}/health/details`, { headers: staff });
  const body = (await res.json()) as { error: { readiness: { state: string } } };
  assert.equal(res.status, 503);
  assert.equal(body.error.readiness.state, "starting");
});

test("an error that is not Terminus's 503 is not turned into one", limit, async () => {
  const broken = { check: async () => { throw new RangeError("not a health result"); } };
  const controller = new HealthDetailsController(
    broken as unknown as HealthCheckService, {} as ReadinessIndicator);
  const res = { status: () => assert.fail("the status must stay") };
  await assert.rejects(controller.details(res as never), RangeError);
});
