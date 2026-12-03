// file: examples/1.8/money-kit/demo.mts
// Inside the package, its own name resolves through its "exports" (self-reference).
import { taxCents } from "money-kit";
import { formatCents } from "money-kit/format";

const tax = taxCents(1999, 2100); // 419.79 cents, rounded half to even
console.log("tax:", formatCents(tax, "EUR"));
