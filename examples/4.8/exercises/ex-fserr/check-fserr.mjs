// file: examples/4.8/exercises/ex-fserr/check-fserr.mjs
// Usage (repository root): node examples/4.8/exercises/ex-fserr/check-fserr.mjs
// Solution: SOLUTION=1, same command (checks examples/4.8/solutions/ex-fserr).
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-fserr` : here;
const { mapFsError, AppError } = await import(pathToFileURL(`${dir}/fs-error.mts`).href);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};
const shape = (e) =>
  `${e.status} ${e.code} ${JSON.stringify(e.message)} ${e.operational}`;
const withCode = (code, path) =>
  Object.assign(new Error(`${code}: failed, open '${path}'`), { code });

let real;
try {
  readFileSync("/nonexistent-4814/orders-secret.json");
} catch (error) {
  real = error;
}
const missing = mapFsError(real);
test("a real ENOENT is a 404 NOT_FOUND, operational",
  missing instanceof AppError && missing instanceof Error
    && shape(missing) === '404 NOT_FOUND "not found" true');
test("... with the original as its cause", missing.cause === real);
test("... and no path in the message",
  !missing.message.includes("orders-secret") && !missing.message.includes("nonexistent"));

const denied = withCode("EACCES", "/srv/acme/.hidden-dir");
const full = withCode("ENOSPC", "/srv/acme/data");
const d = mapFsError(denied);
const f = mapFsError(full);
test("EACCES is a 500 STORAGE_FAILED that says nothing, operational",
  shape(d) === '500 STORAGE_FAILED "" true');
test("ENOSPC is a 500 STORAGE_FAILED that says nothing, operational",
  shape(f) === '500 STORAGE_FAILED "" true');
test("the cause is kept for both", d.cause === denied && f.cause === full);
test("no message holds the path",
  !d.message.includes("hidden") && !f.message.includes("data"));

const other = withCode("EISDIR", "/srv/acme");
const o = mapFsError(other);
test("another code is a 500 INTERNAL, not operational, cause kept",
  shape(o) === '500 INTERNAL "" false' && o.cause === other);
const bug = new TypeError("x is undefined");
const b = mapFsError(bug);
test("an Error without a code is a bug: 500 INTERNAL",
  shape(b) === '500 INTERNAL "" false' && b.cause === bug);
const s = mapFsError("ENOENT");
test("a thrown string is not an fs error, even if it reads like one",
  shape(s) === '500 INTERNAL "" false' && s.cause === "ENOENT");
const n = mapFsError(null);
test("null is handled", shape(n) === '500 INTERNAL "" false' && n.cause === null);

if (ok) console.log("PASS: ENOENT is a 404, disk faults say nothing, the cause is kept");
else {
  console.log("FAIL: map ENOENT, EACCES and ENOSPC by code; keep the cause; no path");
  process.exitCode = 1;
}
