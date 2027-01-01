// file: examples/5.9/exercises/ex-codes/check-codes.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-codes. Pure function: no
// service, no port, no clock.
import { finish, load, test } from "../harness.mts";

type Exercise = typeof import("./translate.mts");
const { AppError, translate } =
  await load<Exercise>(import.meta.dirname, "translate.mts");

const shape = (value: unknown): string => value instanceof AppError
  ? `${value.code}/${value.retryable}/${value.message}` : "not an AppError";

await test("each code of the table becomes its AppError", async () => {
  return shape(translate({ code: "INVALID_INPUT", message: "bad qty" }))
      === "INVALID_INPUT/false/bad qty"
    && shape(translate({ code: "NOT_FOUND", message: "no order 7" }))
      === "NOT_FOUND/false/no order 7"
    && shape(translate({ code: "CONFLICT", message: "stale" })) === "CONFLICT/false/stale"
    && shape(translate({ code: "SUPPLIER_UNAVAILABLE", message: "slow" }))
      === "SUPPLIER_UNAVAILABLE/true/slow";
});

await test("the table decides retryable, not the wire", async () => {
  const a = translate({ code: "NOT_FOUND", message: "m", retryable: true });
  const b = translate({ code: "SUPPLIER_UNAVAILABLE", message: "m", retryable: false });
  return a instanceof AppError && !a.retryable && b instanceof AppError && b.retryable;
});

await test("a code with no message keeps the code as the message", async () => {
  return shape(translate({ code: "CONFLICT" })) === "CONFLICT/false/CONFLICT"
    && shape(translate({ code: "CONFLICT", message: 5 })) === "CONFLICT/false/CONFLICT";
});

await test("a refused connection is retryable; the address is not named", async () => {
  const out = translate(new Error("connect ECONNREFUSED 127.0.0.1:9"));
  return out instanceof AppError && out.code === "SUPPLIER_UNAVAILABLE" && out.retryable
    && !out.message.includes("127.0.0.1");
});

await test("a code that is not in the table is returned as it is", async () => {
  const wire = { code: "TEAPOT", message: "m" };
  return translate(wire) === wire;
});

await test("codes that an object would know are not in the table", async () => {
  for (const code of ["constructor", "__proto__", "toString", "hasOwnProperty"]) {
    const wire = { code, message: "m" };
    if (translate(wire) !== wire) return false;
  }
  return true;
});

await test("a code is matched as written: 'not_found' is not NOT_FOUND", async () => {
  const wire = { code: "not_found", message: "m" };
  return translate(wire) === wire;
});

await test("a reply's code wins over the words ECONNREFUSED in its text", async () => {
  const wire = Object.assign(new Error("ECONNREFUSED"), { code: "NOT_FOUND" });
  return shape(translate(wire)) === "NOT_FOUND/false/ECONNREFUSED";
});

await test("a code that is not a string is returned as it is", async () => {
  const wire = { code: 404, message: "m" };
  const list = { code: ["NOT_FOUND"], message: "m" };
  return translate(wire) === wire && translate(list) === list;
});

await test("an AppError, a plain Error, a string, null and undefined pass", async () => {
  const app = new AppError("NOT_FOUND", "m");
  const bug = new TypeError("x is not a function");
  return app.name === "AppError" && !app.retryable && translate(app) === app
    && translate(bug) === bug && translate("boom") === "boom"
    && translate(null) === null && translate(undefined) === undefined;
});

finish("a reply's code becomes an AppError from the table; the rest is rethrown",
  "ex-codes: a table from wire codes to AppErrors, and nothing else translated");
