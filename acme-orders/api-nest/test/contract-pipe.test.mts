// file: acme-orders/api-nest/test/contract-pipe.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { BadRequestException } from "@nestjs/common";
import type { ArgumentMetadata } from "@nestjs/common";
import * as z from "zod";
import { ContractPipe } from "../src/pipeline/contract-pipe.mts";

const limit = { timeout: 30_000 };
const pipe = new ContractPipe();
const ref = z.string().min(1, "ref is required");
const page = z.object({
  limit: z.number().min(1, "limit is 1 or more"),
  cursor: z.string().min(1, "cursor is empty"),
});

// What the pipe throws for a bad value, or "passed" when it did not throw.
async function refusal(value: unknown, metadata: ArgumentMetadata): Promise<unknown> {
  try {
    await pipe.transform(value, metadata);
  } catch (error) {
    return error instanceof BadRequestException ? error.getResponse() : error;
  }
  return "passed";
}

test("the code follows the place of the value; messages are joined", limit, async () => {
  for (const [type, code] of [
    ["body", "INVALID_ORDER"], ["query", "INVALID_QUERY"], ["param", "INVALID_PARAM"],
  ] as const) {
    assert.deepEqual(await refusal("", { type, schema: ref }),
      { error: { code, message: "ref is required" } }, type);
  }
  assert.equal(await pipe.transform("PO-1", { type: "param", schema: ref }), "PO-1");
  const twice = await refusal({ limit: 0, cursor: "" }, { type: "query", schema: page });
  assert.deepEqual(twice,
    { error: { code: "INVALID_QUERY", message: "limit is 1 or more; cursor is empty" } });
});

test("a custom parameter and a parameter with no schema pass through", limit,
  async () => {
    assert.equal(await pipe.transform("", { type: "custom", schema: ref }), "");
    assert.equal(await pipe.transform("", { type: "body" }), "");
  });
