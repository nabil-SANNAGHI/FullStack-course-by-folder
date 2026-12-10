// file: acme-orders/src/orders/order-input.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { ZodError } from "zod";
import { ValidationError } from "#lib/errors.mts";
import { parseSupplierOrder } from "./order-input.mts";
import type { SupplierOrder } from "./order-input.mts";

// Equal (Section 1.11.5): true only when the two types are the same type.
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

const good = {
  ref: "S-1",
  tenantId: "acme",
  currency: "USD",
  lines: [{ sku: "MUG", quantity: 2, unitPrice: "12.50" }],
};

// The message of the one expected failure, or a test failure if the row parsed.
function failure(input: unknown): ValidationError {
  const result = parseSupplierOrder(input);
  assert.equal(result.ok, false);
  if (result.ok) throw new Error("expected an Err");
  return result.error;
}

test("a valid row parses to a new object", () => {
  const result = parseSupplierOrder(good);
  assert.deepEqual(result, { ok: true, value: good });
  assert.notEqual(result.ok && result.value, good);
});

test("an order may have no lines: the domain refuses it, not the schema", () => {
  assert.equal(parseSupplierOrder({ ...good, lines: [] }).ok, true);
});

test("unknown keys are stripped", () => {
  const result = parseSupplierOrder({ ...good, isAdmin: true });
  assert.deepEqual(result.ok && result.value, good);
});

test("null and non-objects are refused with one message", () => {
  for (const input of [null, 7, "text", undefined]) {
    assert.match(failure(input).message, /^supplier row is invalid: Invalid input/);
  }
});

const broken: readonly (readonly [string, unknown, string])[] = [
  ["empty ref", { ...good, ref: "" }, "ref: Too small"],
  ["2-letter currency", { ...good, currency: "US" }, "currency: Invalid string"],
  ["lower-case currency", { ...good, currency: "usd" }, "currency: Invalid string"],
  [
    "fractional quantity",
    { ...good, lines: [{ ...good.lines[0], quantity: 1.5 }] },
    "lines.0.quantity: Invalid input",
  ],
  [
    "zero quantity",
    { ...good, lines: [{ ...good.lines[0], quantity: 0 }] },
    "lines.0.quantity: Too small",
  ],
  [
    "text quantity",
    { ...good, lines: [{ ...good.lines[0], quantity: "2" }] },
    "lines.0.quantity: Invalid input",
  ],
  [
    "non-decimal unit price",
    { ...good, lines: [{ ...good.lines[0], unitPrice: "12,50" }] },
    "lines.0.unitPrice: Invalid string",
  ],
];

for (const [name, input, expected] of broken) {
  test(`${name} is refused and the message names the path`, () => {
    assert.ok(failure(input).message.includes(expected), failure(input).message);
  });
}

test("several issues arrive together, each with its path", () => {
  const message = failure({
    ref: "S-2",
    tenantId: "acme",
    currency: "usd",
    lines: [{ sku: "", quantity: 1.5, unitPrice: "x" }],
  }).message;
  const paths = ["currency", "lines.0.sku", "lines.0.quantity", "lines.0.unitPrice"];
  for (const path of paths) {
    assert.ok(message.includes(`${path}: `), `${path} missing from: ${message}`);
  }
});

test("the cause is the ZodError, so a caller can read the issues", () => {
  const cause = failure({ ...good, currency: "usd" }).cause;
  assert.ok(cause instanceof ZodError);
  assert.deepEqual(
    cause.issues.map(({ code, path }) => [code, path]),
    [["invalid_format", ["currency"]]],
  );
});

test("type test: the schema gives the readonly shape", () => {
  type Expected = Readonly<{
    ref: string;
    tenantId: string;
    currency: string;
    lines: readonly Readonly<{ sku: string; quantity: number; unitPrice: string }>[];
  }>;
  const same: Equal<SupplierOrder, Expected> = true; // false would not compile
  assert.equal(same, true);
});
