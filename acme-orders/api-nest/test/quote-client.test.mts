// file: acme-orders/api-nest/test/quote-client.test.mts
// The client's translation of every failure, against a fake ClientProxy (Section
// 5.9.10, level three): no socket, no service.
import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { AppError } from "acme-orders";
import { NEVER } from "rxjs";
import { QuoteClient } from "../src/quote/quote-client.mts";
import { TenantContext } from "../src/tenant/tenant-context.mts";
import { fails, fakeClient, replies } from "./quote-helpers.mts";

const body = { lines: [{ sku: "MUG", quantity: 1, unitPriceMinor: 100 }] };
const quote = {
  subtotal: { amountMinor: 100, currency: "EUR" },
  total: { amountMinor: 600, currency: "EUR" },
  applied: [],
};

function inTenant<T>(tenants: TenantContext, work: () => Promise<T>): Promise<T> {
  return tenants.run(() => {
    tenants.resolve("t-acme");
    return work();
  });
}

test("the call carries the tenant in an envelope", async () => {
  const tenants = new TenantContext();
  const seen: unknown[] = [];
  const client = new QuoteClient(
    fakeClient((pattern, data) => { seen.push([pattern, data]); return replies(quote); }),
    tenants, 1_000);
  assert.deepEqual(await inTenant(tenants, () => client.quote(body)), quote);
  assert.deepEqual(seen, [
    ["quote", { meta: { tenant: "t-acme", requestId: "none" }, payload: body }],
  ]);
});

test("a call with no tenant is refused before it is sent", async () => {
  const seen: unknown[] = [];
  const client = new QuoteClient(
    fakeClient((pattern) => { seen.push(pattern); return replies(quote); }),
    new TenantContext(), 1_000);
  await assert.rejects(client.quote(body), /no tenant/);
  assert.deepEqual(seen, []);
});

test("an INVALID_INPUT answer is an AppError INVALID_INPUT, not retryable", async () => {
  const tenants = new TenantContext();
  const client = new QuoteClient(
    fakeClient(() => fails({ code: "INVALID_INPUT", message: "bad sku" })),
    tenants, 1_000);
  await assert.rejects(inTenant(tenants, () => client.quote(body)), (e: unknown) =>
    e instanceof AppError && e.code === "INVALID_INPUT" && !e.retryable &&
    e.message === "bad sku");
});

test("a refused and a closed connection are retryable outages", async () => {
  const tenants = new TenantContext();
  for (const message of ["connect ECONNREFUSED 127.0.0.1:1", "Connection closed"]) {
    const thrown = new Error(message);
    const client = new QuoteClient(fakeClient(() => fails(thrown)), tenants, 1_000);
    await assert.rejects(inTenant(tenants, () => client.quote(body)), (e: unknown) =>
      e instanceof AppError && e.code === "SUPPLIER_UNAVAILABLE" && e.retryable &&
      e.cause === thrown);
  }
});

test("no answer within the deadline is SUPPLIER_UNAVAILABLE, retryable", async () => {
  const tenants = new TenantContext();
  const client = new QuoteClient(fakeClient(() => NEVER), tenants, 5);
  await assert.rejects(inTenant(tenants, () => client.quote(body)), (e: unknown) =>
    e instanceof AppError && e.code === "SUPPLIER_UNAVAILABLE" && e.retryable &&
    /in time/.test(e.message) && (e.cause as Error).name === "TimeoutError");
});

test("an unplanned error is not hidden as an outage", async () => {
  const tenants = new TenantContext();
  const client = new QuoteClient(
    fakeClient(() => fails(new TypeError("a bug"))), tenants, 1_000);
  await assert.rejects(inTenant(tenants, () => client.quote(body)), TypeError);
});

test("a thrown string or null is not mangled into something else", async () => {
  const tenants = new TenantContext();
  for (const thrown of ["boom", null]) {
    const client = new QuoteClient(fakeClient(() => fails(thrown)), tenants, 1_000);
    await assert.rejects(inTenant(tenants, () => client.quote(body)),
      (e: unknown) => e === thrown);
  }
});
