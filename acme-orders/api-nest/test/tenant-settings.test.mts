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
// tenant's setting was ignored. No test waits for a time: each starts its requests, reads
// the short one's 503 first (the server's own timer answers it, however long that takes),
// and only then opens the gate; the long request must still be answered 200. A fetch has
// an abort signal, so a regression fails in seconds, not after the test's 30 s limit.
const tenants = JSON.stringify({
  tenants: { "t-acme": {}, "t-globex": { timeoutMs: 30_000 } },
});
const patient = () => ({ signal: AbortSignal.timeout(5_000) });

test("a tenant's own deadline beats the default; the others get it", limit, async (t) => {
  gate = Promise.withResolvers<void>();
  t.after(() => gate.resolve());
  const { base } = await startPipeline(t, [Work], 20, { TENANTS_JSON: tenants });
  const own = fetch(`${base}/work`, { headers: globex, ...patient() });
  const cut = await fetch(`${base}/work`, { headers: acme, ...patient() });
  assert.equal(cut.status, 503);
  assert.equal(await cut.text(), '{"error":{"code":"TIMEOUT"}}');
  gate.resolve();
  assert.equal((await own).status, 200);
});

test("a public route has no tenant and takes the default deadline", limit, async (t) => {
  gate = Promise.withResolvers<void>();
  t.after(() => gate.resolve());
  const { base } = await startPipeline(t, [OpenWork], 20, { TENANTS_JSON: tenants });
  assert.equal((await fetch(`${base}/open`, patient())).status, 503);
});
