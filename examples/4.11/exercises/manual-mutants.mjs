// file: examples/4.11/exercises/manual-mutants.mjs
// The hand-written mutants of the exercise solutions (Section 4.11.14): semantic changes
// the generator of ../mutate.mjs does not invent. Each has a class and one or more exact
// text edits; an edit whose text is not in the file exactly once stops the listing.
//   node manual-mutants.mjs list <root>
//   node manual-mutants.mjs apply <root> <target> <id>   (prints ok)
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const S = "examples/4.11/solutions";
const EXIT = `${S}/ex-exit/exit-code.mts`;
const READY = `${S}/ex-readyz/readyz.mts`;
const BUDGET = `${S}/ex-budget/budget.mts`;
const HEAP = `${S}/ex-heap/heap-flag.mts`;
const STEP = `${S}/ex-steps/per-step.mts`;
const DRAIN = `${S}/ex-drainz/drainz.mts`;
const m = (file, cls, ...edits) => ({ file, cls, edits });
export const MUTANTS = [
  m(EXIT, "own property", ["Object.hasOwn(table, signal)", "signal in table"]),
  m(EXIT, "unknown name", [
    "if (number === undefined) throw new RangeError(`not a signal name: ${signal}`);",
    "if (number === undefined) return 128;"]),
  m(EXIT, "error type", ["throw new RangeError(", "throw new Error("]),
  m(READY, "close", ["close: state === \"draining\"",
    "close: state !== \"ready\""]),
  m(READY, "close", ["close: state === \"draining\"", "close: true"]),
  m(READY, "copy", ["reasons: [...failing]", "reasons: failing"]),
  m(READY, "reasons", ["reasons: [state]", "reasons: [state, ...failing]"]),
  m(READY, "reasons", ["const body = { status: \"unavailable\", reasons: [state] };",
    "const body = { status: \"unavailable\", reasons: [...failing, state] };"]),
  m(READY, "body", ["body: { status: \"ok\" }", "body: { status: \"ok\", reasons: [] }"]),
  m(BUDGET, "rounding", ["Math.round(graceSeconds * 1_000)", "graceSeconds * 1_000"]),
  m(BUDGET, "rounding", ["Math.ceil(graceMs - preStopMs - readinessMs - MARGIN_MS) - 1",
    "Math.floor(graceMs - preStopMs - readinessMs - MARGIN_MS - 1)"]),
  m(BUDGET, "cap", ["Math.min(room, MAX_MS)", "room"]),
  m(BUDGET, "input", ["|| value < 0)", "|| value <= 0)"]),
  m(BUDGET, "input", ["!Number.isFinite(value) || value < 0", "value < 0"]),
  m(BUDGET, "input", ["Math.round(preStopSeconds * 1_000)", "preStopSeconds * 1_000"]),
  m(HEAP, "rounding", ["Math.floor((limitMiB", "Math.round((limitMiB"]),
  m(HEAP, "processes", ["!Number.isInteger(processes) || processes < 1",
    "processes < 1"]),
  m(HEAP, "processes", ["!Number.isInteger(processes) || processes < 1",
    "!(processes > 0)"]),
  m(HEAP, "input", ["!Number.isFinite(value) || value < 0", "value < 0"]),
  m(STEP, "failed", ["return \"failed\";", "return \"done\";"]),
  m(STEP, "abort check", ["budget.signal.aborted ? \"timed out\" : outcome",
    "outcome"]),
  m(STEP, "listener", ["{ once: true }", "{ once: false }"]),
  m(STEP, "shared signal", [
    "  for (const step of steps) {\n    const budget = new AbortController();\n",
    "  const budget = new AbortController();\n  for (const step of steps) {\n"]),
  m(STEP, "timer", ["clock.setTimer(() => budget.abort(), perStepMs)",
    "clock.setTimer(() => budget.abort(), perStepMs + 1)"]),
  m(STEP, "race", ["await Promise.race([work, expired])", "await work"]),
  m(DRAIN, "removal", ["  server.removeAllListeners(\"request\");\n", ""]),
  m(DRAIN, "path", ["pathname !== \"/drainz\"", "!pathname.startsWith(\"/drainz\")"]),
  m(DRAIN, "path", ["pathname !== \"/drainz\"",
    "!(req.url ?? \"\").startsWith(\"/drainz\")"]),
  m(DRAIN, "this", ["listener.call(server, req, res)", "listener(req, res)"]),
  m(DRAIN, "405", ["allow: \"GET, HEAD\"", "allow: \"GET\""]),
  m(DRAIN, "500", ["error === null ? 200 : 500", "200"]),
  m(DRAIN, "500", ["error === null ? { open } : { error: \"unavailable\" }",
    "{ open }"]),
  m(DRAIN, "header", ["\"content-length\": Buffer.byteLength(text),\n", ""]),
  m(DRAIN, "header", ["\"cache-control\": \"no-store\",\n", ""]),
  m(DRAIN, "count", ["server.getConnections((error, open) => {",
    "server.getConnections((error, open0) => {\n      const open = open0 - 1;"]),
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
