// file: acme-orders/web/src/checkout/schema.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkoutSchema } from "./schema.ts";
import { validateForm } from "./validate.ts";
import type { StandardSchemaV1 } from "./validate.ts";

const valid = { customer: "Ada Lovelace", email: "ada@example.com", note: "" };

test("accepts valid input and trims the text fields", () => {
  const result = checkoutSchema.safeParse({ ...valid, customer: "  Ada  ", note: " x " });
  assert.deepEqual(result.data, { customer: "Ada", email: "ada@example.com", note: "x" });
});

test("rejects each broken field with its own message and path", () => {
  const cases = [
    [{ customer: " A " }, "customer", "Enter the customer's name (2 to 80 characters)."],
    [{ customer: "x".repeat(81) }, "customer",
      "Enter the customer's name (2 to 80 characters)."],
    [{ email: "ada@" }, "email", "Enter a valid e-mail address."],
    [{ email: "" }, "email", "Enter a valid e-mail address."],
    [{ note: "x".repeat(201) }, "note", "Keep the note to 200 characters."],
  ] as const;
  for (const [change, path, message] of cases) {
    const result = checkoutSchema.safeParse({ ...valid, ...change });
    assert.deepEqual(
      result.error?.issues.map((issue) => [issue.path.join("."), issue.message]),
      [[path, message]],
    );
  }
});

const formData = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.append(name, value);
  return data;
};

test("validateForm turns issues into messages per field", async () => {
  const bad = formData({ customer: "A", email: "ada@", note: "" });
  assert.deepEqual(await validateForm(checkoutSchema, bad), {
    ok: false,
    fieldErrors: {
      customer: ["Enter the customer's name (2 to 80 characters)."],
      email: ["Enter a valid e-mail address."],
    },
    formErrors: [],
  });
  const good = await validateForm(checkoutSchema, formData(valid));
  assert.deepEqual(good, { ok: true, data: valid });
});

test("validateForm accepts any Standard Schema, even an async one", async () => {
  // Written by hand: no library, a validate that returns a promise.
  const evenOnly: StandardSchemaV1<unknown, { n: number }> = {
    "~standard": {
      version: 1,
      vendor: "hand-written",
      validate: async (value) => {
        const n = Number((value as { n?: unknown }).n);
        if (n % 2 === 0) return { value: { n } };
        return { issues: [{ message: "odd", path: ["n"] }] };
      },
    },
  };
  assert.deepEqual(await validateForm(evenOnly, formData({ n: "4" })), {
    ok: true,
    data: { n: 4 },
  });
  const odd = await validateForm(evenOnly, formData({ n: "3" }));
  assert.deepEqual(odd, { ok: false, fieldErrors: { n: ["odd"] }, formErrors: [] });
});
