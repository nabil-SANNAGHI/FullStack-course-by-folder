// file: examples/4.9/exercises/ex-arg/check-arg.mjs
// Usage (repository root): node examples/4.9/exercises/ex-arg/check-arg.mjs
// Solution: SOLUTION=1, same command (checks examples/4.9/solutions/ex-arg).
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-arg` : here;
const { safeArg, toolArgs, showName } = await import(
  pathToFileURL(`${dir}/safe-arg.mts`).href);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};
const rejects = (value) => {
  try {
    safeArg(value);
    return false;
  } catch (error) {
    return error instanceof TypeError;
  }
};

test("plain names pass unchanged",
  ["report-1.txt", "a.b_c", "A", "x".repeat(300)].every((v) => safeArg(v) === v));
test("a command separator is rejected: \"a; echo X\"", rejects("a; echo X"));
test("an option is rejected: \"--output=/x\" and \"-x\"",
  rejects("--output=/x") && rejects("-x") && rejects("-"));
test("an empty text, a space, a newline, a slash and a non-ASCII letter are rejected",
  ["", "a b", "a\nb", "../x", "caf\u00e9"].every(rejects));
test("the end of the text counts: \"ok\\n\" is rejected", rejects("ok\n"));
test("toolArgs puts \"--\" before the name",
  JSON.stringify(toolArgs("x.txt")) === '["--","x.txt"]');
test("toolArgs checks the name", (() => {
  try {
    toolArgs("a; echo X");
    return false;
  } catch {
    return true;
  }
})());
test("showName passes a good name to the child as one argument",
  JSON.stringify(await showName("report-1.txt")) === '["report-1.txt"]');
test("showName never starts a child for a bad name", await showName("a; echo X")
  .then(() => false, (error) => error instanceof TypeError));

if (ok) console.log("PASS: a whitelist, no leading dash, \"--\", no shell");
else {
  console.log("FAIL: anchor the pattern; refuse a leading \"-\"; put \"--\" first");
  process.exitCode = 1;
}
