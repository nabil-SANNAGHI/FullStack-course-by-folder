// file: examples/5.9/exercises/ex-version/check-version.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-version. Pure function: no
// service, no port, no clock.
import { NONE, finish, load, test } from "../harness.mts";

type Exercise = typeof import("./envelope.mts");
const { openEnvelope, CodedError } =
  await load<Exercise>(import.meta.dirname, "envelope.mts");

const codeOf = (message: unknown): unknown => {
  try { openEnvelope(message); return NONE; } catch (error: unknown) {
    return error instanceof CodedError ? error.code : error;
  }
};
const env = (meta: Record<string, unknown>) => ({ meta, payload: { n: 7 } });

await test("version 1 opens: tenant, request id and payload", async () => {
  const opened = openEnvelope(env({ v: 1, tenant: "acme", requestId: "r-1" }));
  return opened.tenant === "acme" && opened.requestId === "r-1"
    && JSON.stringify(opened.payload) === "{\"n\":7}";
});

await test("no version means 1, and a missing request id is 'none'", async () => {
  const opened = openEnvelope(env({ tenant: "acme" }));
  return opened.tenant === "acme" && opened.requestId === "none";
});

await test("an unknown version is refused, with a tenant or not", async () => {
  return codeOf(env({ v: 2, tenant: "acme" })) === "UNSUPPORTED_VERSION"
    && codeOf(env({ v: 2 })) === "UNSUPPORTED_VERSION"
    && codeOf(env({ v: 0, tenant: "acme" })) === "UNSUPPORTED_VERSION";
});

await test("a version that is not the number 1 is refused", async () => {
  return ["1", null, Number.NaN, true, [1], {}].every((v) =>
    codeOf(env({ v, tenant: "acme" })) === "UNSUPPORTED_VERSION");
});

await test("the refusal does not echo what the sender wrote", async () => {
  try { openEnvelope(env({ v: "secret-9", tenant: "acme" })); return false; } catch (e) {
    return e instanceof Error && !e.message.includes("secret-9");
  }
});

await test("no tenant is NO_TENANT: missing, empty, or not a string", async () => {
  return codeOf(env({ v: 1 })) === "NO_TENANT"
    && codeOf(env({ v: 1, tenant: "" })) === "NO_TENANT"
    && codeOf(env({ v: 1, tenant: 42 })) === "NO_TENANT"
    && codeOf({ payload: 1 }) === "NO_TENANT"
    && codeOf({ meta: "acme", payload: 1 }) === "NO_TENANT";
});

await test("a message that is not an object is INVALID_INPUT", async () => {
  return [null, undefined, "acme", 7].every((m) => codeOf(m) === "INVALID_INPUT");
});

await test("a version of undefined is no version; the error is named", async () => {
  try { openEnvelope(env({ v: 2, tenant: "acme" })); return false; } catch (e) {
    return e instanceof CodedError && e.name === "CodedError"
      && openEnvelope(env({ v: undefined, tenant: "acme" })).tenant === "acme";
  }
});

await test("a request id that is not a string is 'none'", async () => {
  return openEnvelope(env({ tenant: "acme", requestId: 5 })).requestId === "none";
});

finish("the version is read first; an unknown one is refused",
  "ex-version: read meta.v, refuse a version the receiver does not know");
