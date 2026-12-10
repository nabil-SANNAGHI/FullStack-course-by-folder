// file: examples/1.12/cheat-sheet.mts
// Chapter 1.12 on one page. Run: node examples/1.12/cheat-sheet.mts
import * as z from "zod";

// 1. Config: `strict` plus noUncheckedIndexedAccess and exactOptionalPropertyTypes for
//    new code. `nodenext` for Node.js, `bundler` for bundlers. `target` is the emitted
//    syntax, `lib` the typings (Sections 1.12.2 and 1.12.3).
// 2. Erasable syntax only (no enum, no parameter properties) and `import type` for
//    types, so `node` and `tsc` agree (Section 1.12.4).
// 3. Untyped JavaScript gets a `.d.mts` beside it: the smallest one that covers what
//    you call. Code others import gets declaration emit; under
//    `isolatedDeclarations` write explicit annotations on exports (1.12.5, 1.12.6).

// 4. A guard is a promise the compiler believes: if its body lies, the type is wrong.
function isCents(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value);
}
console.log("guard:", isCents(250), isCents("250"));

// 5. Parse at the boundary, then use only the parsed value. One schema gives the
//    check and the type.
const row = z.object({ sku: z.string().min(1), quantity: z.coerce.number().int() });
type Row = z.infer<typeof row>;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
  ? true
  : false; // Section 1.11.5
const sameType: Equal<Row, { sku: string; quantity: number }> = true;
console.log("z.infer type test:", sameType);

const raw: unknown = JSON.parse('{"sku":"A-1","quantity":"3"}');
const good = row.safeParse(raw);
console.log("schema:", good.success ? good.data : "invalid");
const bad = row.safeParse({ sku: "", quantity: "x" });
if (!bad.success) {
  for (const issue of bad.error.issues) {
    console.log("issue:", `${issue.code} at [${issue.path.join(".")}]`);
  }
}

// 6. Types are erased, so data needs a check: this object has no trace of `Row`.
const parsed: Row = { sku: "A-1", quantity: 3 };
console.log("at run time:", JSON.stringify(parsed), typeof parsed);

// The compile errors these rules prevent are in examples/1.12/broken/cheat-errors.mts.
