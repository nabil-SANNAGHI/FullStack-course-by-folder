// file: acme-orders/api-nest/test/quote-handler.test.mts
// The quote handler as a plain class: no transport, no socket (Section 5.9.10, level
// one).
import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { RpcException } from "@nestjs/microservices";
import { getContext } from "../../server/src/context/request-context.mts";
import { open } from "../src/quote/envelope.mts";
import type { Envelope } from "../src/quote/envelope.mts";
import { quoteBody } from "../src/quote/quote.dto.mts";
import type { QuoteBodyDto } from "../src/quote/quote.dto.mts";
import { QuoteHandler } from "../src/quote/quote.handler.mts";
import { QuoteService } from "../src/quote/quote.service.mts";
import { TenantContext } from "../src/tenant/tenant-context.mts";
import { rowsLogger } from "./helpers.mts";

const lines = [{ sku: "MUG", quantity: 2, unitPriceMinor: 3_000 }];

// `null` means "no tenant at all": a default parameter would turn `undefined` into one.
const envelope = (payload: unknown, tenant: string | null = "t-acme") =>
  ({
    meta: { ...(tenant === null ? {} : { tenant }), requestId: "req-1" },
    payload,
  }) as unknown as Envelope<QuoteBodyDto>;

function handler() {
  const { logger, rows } = rowsLogger();
  const tenants = new TenantContext();
  return { rows, handler: new QuoteHandler(new QuoteService(logger), tenants) };
}

const priced = (rows: ReadonlyArray<Record<string, unknown>>) =>
  rows.filter((r) => String(r["msg"]).startsWith("priced"));

test("a quote: subtotal, promotion and shipping from the core pricer", async () => {
  const { handler: h } = handler();
  assert.deepEqual(await h.quote(envelope({ lines })), {
    subtotal: { amountMinor: 6_000, currency: "EUR" },
    total: { amountMinor: 6_000, currency: "EUR" },
    applied: ["SAVE5"],
  });
});

test("free shipping from the threshold", async () => {
  const { handler: h } = handler();
  const big = [{ sku: "MUG", quantity: 4, unitPriceMinor: 3_000 }];
  assert.equal((await h.quote(envelope({ lines: big }))).total.amountMinor, 11_500);
});

test("a bad payload is an RpcException with a stable code and Zod's text", async () => {
  const { handler: h } = handler();
  const noSku = { lines: [{ sku: "", quantity: 1, unitPriceMinor: 1 }] };
  // the texts are Zod 4.6.7's (course/versions.md): a Zod upgrade may reword them
  const bad: Array<[unknown, string]> = [
    [{ lines: [] }, "Too small: expected array to have >=1 items"],
    [noSku, "Too small: expected string to have >=1 characters"],
    [{}, "Invalid input: expected array, received undefined"],
  ];
  for (const [payload, message] of bad) {
    await assert.rejects(h.quote(envelope(payload)), (e: unknown) =>
      e instanceof RpcException &&
      JSON.stringify(e.getError()) ===
        JSON.stringify({ code: "INVALID_INPUT", message }));
  }
});

test("a message with no tenant is refused before any work", async () => {
  const { handler: h, rows } = handler();
  const messages = [envelope({ lines }, null), envelope({ lines }, ""), null, {}];
  for (const message of messages) {
    await assert.rejects(h.quote(message as never), (e: unknown) =>
      e instanceof RpcException &&
      /no tenant/.test((e.getError() as { message: string }).message));
  }
  assert.deepEqual(priced(rows), []);
});

test("the handler runs in the sender's tenant and request id", async () => {
  const { handler: h, rows } = handler();
  await h.quote(envelope({ lines }));
  assert.deepEqual(priced(rows).map((r) => r["requestId"]), ["req-1"]);
});

test("ping answers pong", () => {
  assert.equal(handler().handler.ping(), "pong");
});

test("the schema's limits are the contract's", () => {
  const line = { sku: "MUG", quantity: 1, unitPriceMinor: 1 };
  const one = (patch: object) => ({ lines: [{ ...line, ...patch }] });
  const cases: Array<[string, unknown, boolean]> = [
    ["100 lines", { lines: Array.from({ length: 100 }, () => line) }, true],
    ["101 lines", { lines: Array.from({ length: 101 }, () => line) }, false],
    ["sku of 32", one({ sku: "x".repeat(32) }), true],
    ["sku of 33", one({ sku: "x".repeat(33) }), false],
    ["quantity 0", one({ quantity: 0 }), true],
    ["quantity -1", one({ quantity: -1 }), false],
    ["quantity 1.5", one({ quantity: 1.5 }), false],
    ["quantity 10_000", one({ quantity: 10_000 }), true],
    ["quantity 10_001", one({ quantity: 10_001 }), false],
    ["price 0", one({ unitPriceMinor: 0 }), true],
    ["price -1", one({ unitPriceMinor: -1 }), false],
    ["price 1.5", one({ unitPriceMinor: 1.5 }), false],
    ["price 100_000_000", one({ unitPriceMinor: 100_000_000 }), true],
    ["price 100_000_001", one({ unitPriceMinor: 100_000_001 }), false],
  ];
  for (const [name, value, accepted] of cases) {
    assert.equal(quoteBody.safeParse(value).success, accepted, name);
  }
});

test("the promotion and free shipping start exactly at their thresholds", async () => {
  const { handler: h } = handler();
  const price = async (unitPriceMinor: number) => {
    const one = [{ sku: "MUG", quantity: 1, unitPriceMinor }];
    const quote = await h.quote(envelope({ lines: one }));
    return [quote.total.amountMinor, ...quote.applied];
  };
  assert.deepEqual(await price(4_999), [5_499]);
  assert.deepEqual(await price(5_000), [5_000, "SAVE5"]);
  assert.deepEqual(await price(10_499), [10_499, "SAVE5"]);
  assert.deepEqual(await price(10_500), [10_000, "SAVE5"]);
});

test("SAVE5 runs from the epoch up to, not including, 4_000_000_000_000", async (t) => {
  const { handler: h } = handler();
  const now = t.mock.method(Date, "now");
  const applied = async (ms: number) => {
    now.mock.mockImplementation(() => ms);
    return (await h.quote(envelope({ lines }))).applied;
  };
  assert.deepEqual(await applied(0), ["SAVE5"]);
  assert.deepEqual(await applied(3_999_999_999_999), ["SAVE5"]);
  assert.deepEqual(await applied(4_000_000_000_000), []);
});

test("a RangeError from the pricer is INVALID_INPUT; another error is not", async () => {
  const failing = (error: Error) => new QuoteHandler(
    { price: () => { throw error; } } as unknown as QuoteService, new TenantContext());
  await assert.rejects(failing(new RangeError("negative")).quote(envelope({ lines })),
    (e: unknown) => e instanceof RpcException &&
      JSON.stringify(e.getError()) === '{"code":"INVALID_INPUT","message":"negative"}');
  await assert.rejects(
    failing(new TypeError("a bug")).quote(envelope({ lines })), TypeError);
});

test("open runs the work in the sender's tenant box and request context", async () => {
  const tenants = new TenantContext();
  const message = { meta: { tenant: "t-acme", requestId: "req-1" }, payload: 7 };
  const seen = await open(tenants, message, (n: number) =>
    ({ n, tenant: tenants.current(), context: getContext() }));
  assert.deepEqual(seen, {
    n: 7, tenant: "t-acme", context: { requestId: "req-1", tenantId: "t-acme" },
  });
  const bare = await open(tenants, { meta: { tenant: "t-acme" }, payload: 0 },
    () => getContext()?.requestId);
  assert.equal(bare, "none");
});
