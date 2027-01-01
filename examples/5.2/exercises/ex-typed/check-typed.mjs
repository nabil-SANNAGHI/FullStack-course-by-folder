// file: examples/5.2/exercises/ex-typed/check-typed.mjs
// Usage (repository root): node examples/5.2/exercises/ex-typed/check-typed.mjs
// Solution: SOLUTION=1, same command (checks examples/5.2/solutions/ex-typed).
// Two checks: the TypeScript compiler's own diagnostics for the file (an unused
// @ts-expect-error is an error, so the claim is proved by the compiler, not by a
// regex), then servers on port 0, loopback only, closed before the end.
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import ts from "typescript";
import { finish, load, test } from "../harness.mjs";

const dir = import.meta.dirname;
const file = process.env["SOLUTION"] === "1"
  ? `${dir}/../../solutions/${basename(dir)}/typed.mts` : `${dir}/typed.mts`;
const { typedApp, lieApp } = await load(dir, "typed.mts");

const config = ts.readConfigFile(`${dir}/../../../tsconfig.json`, ts.sys.readFile);
const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, `${dir}/../../..`);
const program = ts.createProgram([file], parsed.options);
const diagnostics = ts.getPreEmitDiagnostics(program, program.getSourceFile(file));
const text = readFileSync(file, "utf8");
test(`the compiler reports no error in typed.mts (${diagnostics.length} found)`,
  diagnostics.length === 0);
test("a @ts-expect-error line is in the file", /^\s*\/\/ @ts-expect-error/m.test(text));

async function post(app, body, raw = false) {
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/orders`, {
      method: "POST", body: raw ? body : JSON.stringify(body),
      headers: { "content-type": "application/json" },
      signal: AbortSignal.timeout(5000),
    });
    return { status: res.status, body: await res.json() };
  } finally {
    server.closeAllConnections();
    server.close();
  }
}
const good = { ref: "PO-1", tenantId: "t1", currency: "EUR", lines: [] };
const bad = { ...good, lines: "none" };
const typed = await post(typedApp(), good);
test("typedApp: a valid order is 201 and the lines are an array",
  typed.status === 201 && typed.body.ref === "PO-1" && typed.body.lines === true);
const refused = await post(typedApp(), bad);
test("typedApp: lines as text is 400 INVALID_ORDER",
  refused.status === 400 && refused.body.error.code === "INVALID_ORDER");
const lie = await post(lieApp(), bad);
test("lieApp: the same body is 201 and the handler sees lines that are not an array",
  lie.status === 201 && lie.body.lines === false);
const broken = await post(lieApp(), "{\"ref\"", true);
test("lieApp keeps the error layer: text that is not JSON is 400 BAD_JSON",
  broken.status === 400 && broken.body.error.code === "BAD_JSON");
finish("typedApp is checked by validate and by the compiler; lieApp shows the lie",
  "ex-typed: validate's generics, a @ts-expect-error, the lie without validate");
