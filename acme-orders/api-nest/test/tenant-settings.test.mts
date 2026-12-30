// file: acme-orders/api-nest/test/tenant-settings.test.mts
// Per-tenant configuration: the tenant's own deadline beats the default, the other
// tenants keep the default. No duration is asserted: one handler waits for a gate.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Controller, Get } from "@nestjs/common";
import { Public } from "../src/auth/metadata.mts";
import { startPipeline } from "./pipeline-helpers.mts";
import { acme, globex } from "./tenant-helpers.mts";

const limit = { timeout: 30_000 };
let gate = Promise.withResolvers<void>();

@Public()
@Controller("open")
class OpenWork {
  @Get()
  async slow(): Promise<string> {
    await gate.promise;
    return "done";
  }
}

@Controller("work")
class Work {
  @Get()
  async slow(): Promise<string> {
    await gate.promise;
    return "done";
  }
}

// The default deadline (20 ms) is shorter than globex's own (30 s): a cut means the
// tenant's setting was ignored. Each test starts its requests, waits 100 ms, opens the
// gate and reads the answers: the 20 ms timer was set first, so it has fired by then,
// and a handler that finishes before a longer deadline would answer 200, not 503.
const tenants = JSON.stringify({
  tenants: { "t-acme": {}, "t-globex": { timeoutMs: 30_000 } },
});
const settle = async () => {
  await new Promise((resolve) => setTimeout(resolve, 100));
  gate.resolve();
};

test("a tenant's own deadline beats the default; the others get it", limit, async (t) => {
  gate = Promise.withResolvers<void>();
  t.after(() => gate.resolve());
  const { base } = await startPipeline(t, [Work], 20, { TENANTS_JSON: tenants });
  const own = fetch(`${base}/work`, { headers: globex });
  const other = fetch(`${base}/work`, { headers: acme });
  await settle();
  assert.equal((await own).status, 200);
  const cut = await other;
  assert.equal(cut.status, 503);
  assert.equal(await cut.text(), '{"error":{"code":"TIMEOUT"}}');
});

test("a public route has no tenant and takes the default deadline", limit, async (t) => {
  gate = Promise.withResolvers<void>();
  t.after(() => gate.resolve());
  const { base } = await startPipeline(t, [OpenWork], 20, { TENANTS_JSON: tenants });
  const open = fetch(`${base}/open`);
  await settle();
  assert.equal((await open).status, 503);
});
