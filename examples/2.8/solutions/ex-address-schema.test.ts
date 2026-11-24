// file: examples/2.8/solutions/ex-address-schema.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { addressSchema } from "./ex-address-schema.ts";

const valid = { street: "Main St 1", line2: "", postalCode: "12345", floor: "3" };

// One row per rule: the fields that differ from `valid`, and the expected outcome.
const cases: { name: string; input: Partial<typeof valid>; floor?: number;
  error?: string }[] = [
  { name: "empty optional line2 passes", input: {}, floor: 3 },
  { name: 'floor "3" is coerced to 3', input: { floor: "3" }, floor: 3 },
  { name: 'floor "abc" fails', input: { floor: "abc" }, error: "floor" },
  { name: 'floor "" becomes 0 and passes', input: { floor: "" }, floor: 0 },
  { name: "short postal code fails", input: { postalCode: "123" },
    error: "postalCode" },
  { name: "blank street fails after trim", input: { street: "  " }, error: "street" },
];

for (const row of cases) {
  test(row.name, () => {
    const result = addressSchema.safeParse({ ...valid, ...row.input });
    if (row.error === undefined) {
      assert.ok(result.success);
      assert.equal(result.data.floor, row.floor);
    } else {
      assert.ok(!result.success);
      assert.deepEqual(result.error.issues.map((i) => i.path.join(".")), [row.error]);
    }
  });
}
