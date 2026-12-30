// file: acme-orders/api-nest/test/tenant-guard.test.mts
// The second global guard (Section 5.6.8): the tenant is the verified principal's, a
// header is only a claim, and a public route has no tenant.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Controller, Get, UnauthorizedException } from "@nestjs/common";
import type { ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Public } from "../src/auth/metadata.mts";
import { TenantContext } from "../src/tenant/tenant-context.mts";
import { TenantGuard } from "../src/tenant/tenant.guard.mts";
import { TenantSettings } from "../src/tenant/tenant-settings.mts";
import { startPipeline } from "./pipeline-helpers.mts";
import { acme, globex } from "./tenant-helpers.mts";

const limit = { timeout: 30_000 };
type Tenant = { tenant: string };

@Controller("who")
class Who {
  readonly tenants: TenantContext;

  constructor(tenants: TenantContext) {
    this.tenants = tenants;
  }

  @Get()
  mine(): Tenant {
    return { tenant: this.tenants.current() };
  }

  @Public()
  @Get("open")
  open(): Tenant {
    return { tenant: this.tenants.current() };
  }
}

test("the tenant is the principal's, read in the handler through the context", limit,
  async (t) => {
    const { base } = await startPipeline(t, [Who]);
    const ana = await fetch(`${base}/who`, { headers: acme });
    assert.deepEqual(await ana.json(), { tenant: "t-acme" });
    const gus = await fetch(`${base}/who`, { headers: globex });
    assert.deepEqual(await gus.json(), { tenant: "t-globex" });
  });

test("a header that agrees is allowed; one that disagrees is 403 TENANT_MISMATCH", limit,
  async (t) => {
    const { base } = await startPipeline(t, [Who]);
    const agree = { ...acme, "x-tenant-id": "t-acme" };
    assert.equal((await fetch(`${base}/who`, { headers: agree })).status, 200);
    const lie = await fetch(`${base}/who`, {
      headers: { ...acme, "x-tenant-id": "t-globex" },
    });
    assert.equal(lie.status, 403);
    assert.deepEqual(await lie.json(),
      { error: { code: "TENANT_MISMATCH", message: "Forbidden" } });
  });

test("a principal whose tenant is not in the registry is 403 TENANT_DISABLED", limit,
  async (t) => {
    const only = JSON.stringify({ tenants: { "t-acme": {} } });
    const { base } = await startPipeline(t, [Who], 10_000, { TENANTS_JSON: only });
    assert.equal((await fetch(`${base}/who`, { headers: acme })).status, 200);
    const res = await fetch(`${base}/who`, { headers: globex });
    assert.equal(res.status, 403);
    assert.deepEqual(await res.json(),
      { error: { code: "TENANT_DISABLED", message: "Forbidden" } });
  });

test("a public route has no tenant: current() fails closed, 500 INTERNAL", limit,
  async (t) => {
    const { base, rows } = await startPipeline(t, [Who]);
    const res = await fetch(`${base}/who/open`);
    assert.equal(res.status, 500);
    assert.equal(await res.text(), '{"error":{"code":"INTERNAL"}}');
    const failed = rows.find((row) => row["msg"] === "request failed");
    assert.match(JSON.stringify(failed), /TenantNotResolvedError/);
    assert.equal(failed?.["tenantId"], "unresolved");
  });

test("the filter logs the tenant of a refused request that got past the principal",
  limit, async (t) => {
    const { base, rows } = await startPipeline(t, [Who]);
    await fetch(`${base}/who`, { headers: { ...acme, "x-tenant-id": "t-globex" } });
    const refused = rows.find((row) => row["msg"] === "request rejected");
    assert.equal(refused?.["tenantId"], "t-acme");
  });

test("the tenant is resolved once per request, and only inside the box", limit, () => {
  const context = new TenantContext();
  assert.throws(() => context.resolve("t-acme"), /did not run/);
  context.run(() => {
    context.resolve("t-acme");
    assert.throws(() => context.resolve("t-globex"), /already resolved/);
    assert.equal(context.current(), "t-acme");
  });
  assert.equal(context.peek(), undefined);
});

// The guard on its own, with no BearerGuard before it (a test that replaced it, or a
// route added to a module that forgot it): it must refuse, not serve.
test("the tenant guard alone fails closed; only own keys are tenants", limit, () => {
  const tenants = new TenantContext();
  const settings = new TenantSettings({ tenants: { "t-acme": {} } }, tenants);
  const guard = new TenantGuard(new Reflector(), tenants, settings);
  const request = { headers: {} };
  const where = {
    getHandler: () => () => undefined,
    getClass: () => class Plain {},
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  assert.throws(() => guard.canActivate(where), (error: unknown) => {
    assert.ok(error instanceof UnauthorizedException);
    assert.deepEqual(error.getResponse(), { error: { code: "UNAUTHENTICATED" } });
    return true;
  });
  assert.equal(settings.has("t-acme"), true);
  assert.equal(settings.has("constructor"), false); // on Object.prototype, not a tenant
  assert.equal(settings.has("toString"), false);
});
