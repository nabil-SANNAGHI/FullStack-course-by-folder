// file: examples/5.9/exercises/manual-mutants.mjs
// The hand-written mutants of the exercise solutions (Section 5.9.14): semantic changes
// the generator of ../mutate.mjs does not invent (a moved check, a loose comparison, a
// leaked value, a second clock read). Each has a class and one or more exact text edits;
// an edit whose text is not in the file exactly once stops the listing.
//   node manual-mutants.mjs list <root>
//   node manual-mutants.mjs apply <root> <target> <id>   (prints ok)
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const S = "examples/5.9/solutions";
const RDY = `${S}/ex-ready/readiness.mts`;
const VER = `${S}/ex-version/envelope.mts`;
const RET = `${S}/ex-retry/retrying.mts`;
const COD = `${S}/ex-codes/translate.mts`;
const DED = `${S}/ex-dedupe/consumer.mts`;
const DLN = `${S}/ex-deadline/deadline.mts`;
const m = (file, cls, ...edits) => ({ file, cls, edits });
const RACE = "      ping().then(() => \"answered\" as const),\n      expired.then(() => \"expired\" as const),\n";
const RACE2 = "      expired.then(() => \"expired\" as const),\n      ping().then(() => \"answered\" as const),\n";
const VBLOCK = "  const version = meta[\"v\"] === undefined ? VERSION : meta[\"v\"];\n  if (version !== VERSION) {\n    // the sender's value is not echoed: it is the sender's text\n    throw new CodedError(\"UNSUPPORTED_VERSION\", `envelope version ${VERSION} only`);\n  }\n";
const TBLOCK = "  const tenant = meta[\"tenant\"];\n  if (typeof tenant !== \"string\" || tenant === \"\") {\n    throw new CodedError(\"NO_TENANT\", \"the message has no tenant\");\n  }\n";
export const MUTANTS = [
  m(RDY, "order", [RACE, RACE2]),
  m(RDY, "order", ["first === \"answered\" ? \"up\" : \"down: timeout\"", "first === \"answered\" ? \"down: timeout\" : \"up\""]),
  m(RDY, "text", ["error.message.includes(\"ECONNREFUSED\")", "error.message.includes(\"REFUSED\")"]),
  m(RDY, "type", ["error instanceof Error && error.message", "error.message"]),
  m(RDY, "rethrow", ["    throw error; // anything else is a bug: the caller sees it", "    return \"down: timeout\";"]),
  m(RDY, "rethrow", ["    throw error; // anything else is a bug: the caller sees it", "    throw new Error(\"not ready\");"]),
  m(RDY, "handled", ["      ping().then(() => \"answered\" as const),", "      ping().then(() => \"answered\" as const, () => \"expired\" as const),"]),
  m(RDY, "calls", ["      ping().then(() => \"answered\" as const),", "      (ping(), ping()).then(() => \"answered\" as const),"]),
  m(VER, "order", [VBLOCK, ""], [TBLOCK, TBLOCK + VBLOCK]),
  m(VER, "loose", ["meta[\"v\"] === undefined ? VERSION : meta[\"v\"]", "meta[\"v\"] ?? VERSION"]),
  m(VER, "loose", ["version !== VERSION", "version != VERSION"]),
  m(VER, "loose", ["meta[\"v\"] === undefined ? VERSION : meta[\"v\"]", "\"v\" in meta ? meta[\"v\"] : VERSION"]),
  m(VER, "echo", ["envelope version ${VERSION} only", "envelope version ${String(version)} refused"]),
  m(VER, "tenant", ["typeof tenant !== \"string\" || tenant === \"\"", "typeof tenant !== \"string\""]),
  m(VER, "tenant", ["typeof tenant !== \"string\" || tenant === \"\"", "tenant === undefined || tenant === \"\""]),
  m(VER, "request id", ["typeof meta[\"requestId\"] === \"string\" ? meta[\"requestId\"] : \"none\"", "String(meta[\"requestId\"] ?? \"none\")"]),
  m(VER, "meta", ["isObject(message[\"meta\"]) ? message[\"meta\"] : {}", "message[\"meta\"] as Record<string, unknown>"]),
  m(VER, "meta", ["isObject(message[\"meta\"]) ? message[\"meta\"] : {}", "(message[\"meta\"] ?? {}) as Record<string, unknown>"]),
  m(VER, "input", ["if (!isObject(message)) {", "if (message === null || message === undefined) {"]),
  m(RET, "await", ["return await send(attempt);", "return send(attempt);"]),
  m(RET, "growth", ["baseDelayMs * 2 ** (attempt - 1)", "baseDelayMs * attempt"]),
  m(RET, "growth", ["baseDelayMs * 2 ** (attempt - 1)", "baseDelayMs * 2 ** attempt"]),
  m(RET, "growth", ["baseDelayMs * 2 ** (attempt - 1)", "baseDelayMs"]),
  m(RET, "last", ["!retryable(error) || attempt === attempts", "!retryable(error)"]),
  m(RET, "last", ["!retryable(error) || attempt === attempts", "!retryable(error) || attempt >= attempts"]),
  m(RET, "last", ["!retryable(error) || attempt === attempts", "!retryable(error) || attempt === attempts - 1"]),
  m(RET, "retryable", ["(error as { retryable?: unknown }).retryable === true", "(error as { retryable?: unknown }).retryable !== false"]),
  m(RET, "retryable", ["(error as { retryable?: unknown }).retryable === true", "Boolean((error as { retryable?: unknown }).retryable)"]),
  m(RET, "retryable", ["typeof error === \"object\" && error !== null\n  && ", "typeof error === \"object\"\n  && "]),
  m(RET, "range", ["Number.isSafeInteger(attempts)", "Number.isInteger(attempts)"]),
  m(RET, "range", ["!Number.isSafeInteger(attempts) || attempts < 1", "attempts < 1"]),
  m(RET, "range", ["attempts < 1) {", "attempts < 0) {"]),
  m(COD, "retryable", ["[\"SUPPLIER_UNAVAILABLE\", { code: \"SUPPLIER_UNAVAILABLE\", retryable: true }]", "[\"SUPPLIER_UNAVAILABLE\", { code: \"SUPPLIER_UNAVAILABLE\", retryable: false }]"]),
  m(COD, "retryable", ["[\"CONFLICT\", { code: \"CONFLICT\", retryable: false }]", "[\"CONFLICT\", { code: \"CONFLICT\", retryable: true }]"]),
  m(COD, "retryable", ["new AppError(entry.code, text, entry.retryable)", "new AppError(entry.code, text, (wire as { retryable?: boolean }).retryable === true)"]),
  m(COD, "table", ["  [\"CONFLICT\", { code: \"CONFLICT\", retryable: false }],\n", ""]),
  m(COD, "table", ["  [\"INVALID_INPUT\", { code: \"INVALID_INPUT\", retryable: false }],\n", ""]),
  m(COD, "table", ["{ code: \"NOT_FOUND\", retryable: false }", "{ code: \"INVALID_INPUT\", retryable: false }"]),
  m(COD, "lookup", ["TABLE.get(wire.code)", "TABLE.get(wire.code.toUpperCase())"]),
  m(COD, "lookup", ["typeof wire?.code === \"string\" ? TABLE.get(wire.code) : undefined", "TABLE.get(String(wire?.code))"]),
  m(COD, "lookup", ["TABLE.get(wire.code)", "(Object.fromEntries(TABLE) as Record<string, { code: Code; retryable: boolean }>)[wire.code]"]),
  m(COD, "message", ["typeof wire?.message === \"string\" ? wire.message : entry.code", "String(wire?.message ?? entry.code)"]),
  m(COD, "message", ["typeof wire?.message === \"string\" ? wire.message : entry.code", "entry.code"]),
  m(COD, "leak", ["\"the service is down\"", "error.message"]),
  m(COD, "refused", ["\"the service is down\", true)", "\"the service is down\", false)"]),
  m(COD, "refused", ["error instanceof Error && error.message.includes(\"ECONNREFUSED\")", "error instanceof Error"]),
  m(COD, "pass", ["  if (error instanceof AppError) return error;\n", ""]),
  m(COD, "order", ["  if (error instanceof Error && error.message.includes(\"ECONNREFUSED\")) {\n    return new AppError(\"SUPPLIER_UNAVAILABLE\", \"the service is down\", true);\n  }\n  return error;", "  return error;"], ["  const wire = error as", "  if (error instanceof Error && error.message.includes(\"ECONNREFUSED\")) {\n    return new AppError(\"SUPPLIER_UNAVAILABLE\", \"the service is down\", true);\n  }\n  const wire = error as"]),
  m(DED, "order", ["      seen.add(id);\n      if (seen.size > maxSeen) seen.delete(seen.values().next().value as string);\n      try {\n        await handle(event);\n", "      try {\n        await handle(event);\n        seen.add(id);\n        if (seen.size > maxSeen) seen.delete(seen.values().next().value as string);\n"]),
  m(DED, "free", ["        seen.delete(id); // a failed event may be delivered again\n", ""]),
  m(DED, "free", ["        seen.delete(id); // a failed event may be delivered again\n        throw error;", "        throw error;"]),
  m(DED, "free", ["        seen.delete(id); // a failed event may be delivered again\n        throw error;", "        seen.delete(id);\n        return \"duplicate\";"]),
  m(DED, "bound", ["seen.size > maxSeen", "seen.size >= maxSeen"]),
  m(DED, "bound", ["seen.delete(seen.values().next().value as string)", "seen.delete([...seen].at(-2) as string)"]),
  m(DED, "bound", ["if (seen.size > maxSeen) seen.delete(seen.values().next().value as string);", "while (seen.size > maxSeen) seen.delete(seen.values().next().value as string);"]),
  m(DED, "bound", ["      if (seen.size > maxSeen) seen.delete(seen.values().next().value as string);\n", ""]),
  m(DED, "range", ["!Number.isSafeInteger(maxSeen) || maxSeen < 1", "maxSeen < 1"]),
  m(DED, "range", ["maxSeen < 1", "maxSeen < 0"]),
  m(DED, "id", ["typeof id !== \"string\" || id === \"\"", "typeof id !== \"string\""]),
  m(DED, "id", ["typeof id !== \"string\" || id === \"\"", "id === undefined || id === \"\""]),
  m(DED, "id", ["throw new RangeError(\"the event has no eventId\");", "return \"duplicate\";"]),
  m(DED, "result", ["      return \"handled\";", "      return \"duplicate\";"]),
  m(DLN, "edge", ["remaining <= 0", "remaining < 0"]),
  m(DLN, "absent", ["expiresAt === undefined", "expiresAt == null"]),
  m(DLN, "absent", ["handler(message.payload, Infinity)", "handler(message.payload, Number.MAX_SAFE_INTEGER)"]),
  m(DLN, "finite", ["typeof expiresAt !== \"number\" || !Number.isFinite(expiresAt)", "typeof expiresAt !== \"number\""]),
  m(DLN, "finite", ["typeof expiresAt !== \"number\" || !Number.isFinite(expiresAt)", "!Number.isFinite(expiresAt)"]),
  m(DLN, "finite", ["typeof expiresAt !== \"number\" || !Number.isFinite(expiresAt)", "typeof expiresAt === \"string\""]),
  m(DLN, "meta", ["message.meta?.expiresAt", "message.meta!.expiresAt"]),
  m(DLN, "clock", ["const remaining = expiresAt - now(); // the clock is read once", "void now();\n    const remaining = expiresAt - now();"]),
  m(DLN, "clock", ["    if (expiresAt === undefined) return handler(message.payload, Infinity);\n", "    void now();\n    if (expiresAt === undefined) return handler(message.payload, Infinity);\n"]),
  m(DLN, "args", ["return handler(message.payload, remaining);", "return handler(message.payload, expiresAt);"]),
  m(DLN, "args", ["return handler(message.payload, remaining);", "return handler(message as P, remaining);"]),
  m(DLN, "args", ["return handler(message.payload, remaining);", "return handler(message.payload, Infinity);"]),
  m(DLN, "text", ["\"the message expired before it was read\"", "`the message ${String(message.payload)} expired`"]),
].map((x, i) => ({ id: i + 1, ...x }));

const [mode, root, target, idText] = process.argv.slice(2);
function change(mutant, text) {
  return mutant.edits.reduce((out, [from, to]) => {
    const first = out.indexOf(from);
    if (first < 0 || out.indexOf(from, first + 1) >= 0) {
      throw new Error(`mutant ${mutant.id}: "${from.trim()}" is not there exactly once`);
    }
    return out.slice(0, first) + to + out.slice(first + from.length);
  }, text);
}
const lineOf = (mutant, text) =>
  text.slice(0, text.indexOf(mutant.edits[0][0])).split("\n").length;
if (mode === "list") {
  for (const mutant of MUTANTS) {
    const text = readFileSync(join(root, mutant.file), "utf8");
    change(mutant, text); // validates every edit
    const [from, to] = mutant.edits[0];
    console.log(JSON.stringify({
      id: mutant.id, file: mutant.file, line: lineOf(mutant, text), cls: mutant.cls,
      from: from.trim(), to: to.trim() === "" ? "(deleted)" : to.trim(),
    }));
  }
} else if (mode === "apply") {
  const mutant = MUTANTS.find((x) => x.id === Number(idText));
  if (mutant === undefined) throw new Error(`no mutant ${idText}`);
  writeFileSync(join(target, mutant.file),
    change(mutant, readFileSync(join(root, mutant.file), "utf8")));
  console.log("ok");
}
