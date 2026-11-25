// file: acme-orders/web/src/perf/compiler.test.ts
// Compiler health: what React Compiler would compile and skip in every component file,
// checked headlessly with its logger (Section 2.10.6). A new skip fails this test.
import { transformSync } from "@babel/core";
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

type CompilerEvent = {
  kind: string;
  fnName?: string | null;
  reason?: string;
  detail?: { reason: string };
};

const src = fileURLToPath(new URL("..", import.meta.url)); // web/src/
const files = globSync("**/*.tsx", { cwd: src })
  .filter((file) => !file.endsWith(".test.tsx"))
  .sort();

// The functions the compiler memoized, and why it skipped any (each reason once).
function compile(file: string): { compiled: string[]; skipped: string[] } {
  const compiled: string[] = [];
  const skipped = new Set<string>();
  const logger = {
    logEvent(_filename: string | null, event: CompilerEvent): void {
      if (event.kind === "CompileSuccess") compiled.push(event.fnName ?? "(anonymous)");
      if (event.kind === "CompileSkip") skipped.add(event.reason ?? "skipped");
      if (event.kind === "CompileError") skipped.add(event.detail?.reason ?? "error");
    },
  };
  const filename = `${src}${file}`;
  transformSync(readFileSync(filename, "utf8"), {
    filename,
    configFile: false,
    babelrc: false,
    code: false, // only the logger's events matter
    parserOpts: { plugins: ["typescript", "jsx"] },
    plugins: [["babel-plugin-react-compiler", { logger }]],
  });
  return { compiled, skipped: [...skipped] };
}

// Known skips. A skipped component runs uncompiled: correct, only not memoized.
const knownSkips: Readonly<Record<string, readonly string[]>> = {
  // try/finally in the submit handler (Section 2.8.7); SubmitButton still compiles.
  "checkout/CheckoutForm.tsx": [
    "(BuildHIR::lowerStatement) Handle TryStatement with a finalizer ('finally') clause",
  ],
};

test("every component file compiles, apart from the known skips", () => {
  assert.ok(files.length > 10, `found only ${files.length} files`);
  for (const file of files) {
    assert.deepEqual(compile(file).skipped, knownSkips[file] ?? [], file);
  }
});

test("the windowed table's components all compile", () => {
  assert.deepEqual(compile("orders/VirtualOrderTable.tsx"), {
    compiled: ["VirtualOrderTable", "Viewport", "Spacer"],
    skipped: [],
  });
});
