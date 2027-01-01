// file: acme-orders/api-nest/test/imports-service.test.mts
// ImportsService without HTTP: two rules that no route shows, because the tenants of the
// fixtures cannot make them visible. The tenant is a stub; the queue is the real one.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { TestContext } from "node:test";
import type { JobInfo, JobQueue } from "../src/jobs/job-queue.mts";
import { createMemoryQueue } from "../src/jobs/memory-queue.mts";
import { ImportsService } from "../src/jobs/imports.service.mts";
import type { TenantContext } from "../src/tenant/tenant-context.mts";
import { FAST } from "./jobs-helpers.mts";

const limit = { timeout: 30_000 };
const rows = [{ ref: "I-1" }];

// A service for whichever tenant `who.tenant` names at the moment of the call.
function serviceOver(t: TestContext, queue: JobQueue) {
  const who = { tenant: "a" };
  const tenants = { current: () => who.tenant } as unknown as TenantContext;
  t.after(() => queue.close());
  return { who, service: new ImportsService(queue, tenants) };
}

test("a claim key cannot be re-split: tenant `a` with key `bK` is not tenant `ab`",
  limit, async (t) => {
    const { who, service } = serviceOver(t, createMemoryQueue(FAST));
    const first = await service.submit("bKey-12345", { rows });
    who.tenant = "ab";
    const second = await service.submit("Key-12345", { rows });
    assert.deepEqual([first.replayed, second.replayed, second.id === first.id],
      [false, false, false]);
  });

test("a failed job whose queue gives no reason is reported as `failed`", limit,
  async (t) => {
    const stub: JobInfo = { id: "x", name: "import-orders", data: { tenant: "a", rows },
      state: "failed", attempts: 2 };
    const queue = { ...createMemoryQueue(FAST), get: async () => stub };
    const { service } = serviceOver(t, queue);
    assert.deepEqual(await service.status("x"),
      { id: "x", status: "failed", attempts: 2, error: "failed" });
  });
