// file: examples/1.8/cheat-sheet.mts
// Chapter 1.8 on one page. Run: node examples/1.8/cheat-sheet.mts
import { createRequire } from "node:module";
import path from "node:path";
import { count, formatCents, increment } from "./cheat-sheet-lib.mts";
import * as lib from "./cheat-sheet-lib.mts";
import rates from "./cheat-sheet-rates.json" with { type: "json" };

// 1. Static imports are loaded, linked and evaluated before this body runs: depth
//    first, in source order, each URL once. So formatCents is ready on line one.
console.log("evaluated before the body:", formatCents(1250));

// 2. Prefer named exports. An import is a live, read-only view of the exporter's
//    binding: it sees every change, and assigning it is TS2632 and a TypeError.
increment();
console.log("live binding:", count, lib.count);

// 3. Top-level await pauses this module's importers (not its siblings). Fine in an
//    entry module like this one; keep it out of libraries, where require() fails.
// 4. A cycle runs but can read a binding before it is initialized (ReferenceError):
//    move the shared value into a third module that both import.

// 5. import() returns a promise of the namespace object, for code that is rarely
//    used. Write literal specifiers: tools follow them, variables hide the target.
const pending = import("./cheat-sheet-lib.mts");
console.log("import():", pending instanceof Promise, (await pending) === lib);

// 6. JSON needs the import attribute with { type: "json" }; it is a default import.
console.log("JSON rate (bps):", rates.EUR);

// 7. .mts and .mjs are always ESM, .cts and .cjs always CommonJS; .js and .ts follow
//    the nearest package.json "type". require(esm) returns the same namespace object
//    unless the graph has top-level await (ERR_REQUIRE_ASYNC_MODULE).
// 8. ESM has no require, module or __dirname: use import.meta and createRequire.
console.log("in ESM:", typeof require, typeof __dirname);
// basename: the last path segment
console.log("folder:", path.basename(import.meta.dirname));
const requireHere = createRequire(import.meta.url); // a require bound to this file
const required: unknown = requireHere("./cheat-sheet-lib.mts");
console.log("require(esm):", required === lib);

// 9. Write the file extension in relative specifiers ("./cheat-sheet-lib.mts").
//    package.json "exports" is the public API (other paths fail with
//    ERR_PACKAGE_PATH_NOT_EXPORTED); "imports" holds private "#" aliases.
// 10. A bundler follows static imports into one bundle and each import() target into
//    a chunk, drops unused exports (tree shaking) unless a module may have side
//    effects ("sideEffects" in package.json), lowers syntax to the build target and
//    writes source maps for readable stack traces (node --enable-source-maps).
