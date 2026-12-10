// file: examples/1.12/solutions/ex-legacy-types/main.mts
// Solution of Guided 2 (Section 1.12.15): the declaration file makes it compile.
import { assertSku, isSku, reserve, stockOf } from "./inventory.mjs";

const input: unknown = "MUG-1";
if (isSku(input)) {
  console.log(input.toLowerCase(), stockOf(input));
  reserve(input, 2);
  console.log(stockOf(input));
}

const other: unknown = "mug";
try {
  assertSku(other);
  console.log(other.length);
} catch (error) {
  console.log(error instanceof Error ? error.message : "?");
}
