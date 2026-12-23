// file: examples/4.11/exercises/ex-exit/check-exit.mjs
// Usage (repository root): node examples/4.11/exercises/ex-exit/check-exit.mjs
// Solution: SOLUTION=1, same command (checks examples/4.11/solutions/ex-exit).
import { constants } from "node:os";
import { finish, load, test } from "../harness.mjs";

const { exitCodeFor } = await load(import.meta.dirname, "exit-code.mts");
const throwsRange = (name) => {
  try {
    exitCodeFor(name);
    return false;
  } catch (error) {
    return error instanceof RangeError;
  }
};

test("the two signals of a stop: SIGTERM is 143, SIGINT is 130",
  exitCodeFor("SIGTERM") === 143 && exitCodeFor("SIGINT") === 130);
test("SIGKILL is 137 (the OOM kill) and SIGHUP is 129",
  exitCodeFor("SIGKILL") === 137 && exitCodeFor("SIGHUP") === 129);
test("every name in os.constants.signals: 128 plus its number",
  Object.entries(constants.signals).every(([name, n]) => exitCodeFor(name) === 128 + n));
test("a short name or a wrong case throws RangeError",
  throwsRange("TERM") && throwsRange("sigterm") && throwsRange("SIGFOO") &&
  throwsRange(""));
test("names that every object has are not signals",
  throwsRange("toString") && throwsRange("constructor") && throwsRange("__proto__"));
finish("128 plus the number, and a RangeError for anything else",
  "exitCodeFor: 128 plus os.constants.signals[name]; RangeError for a name not there");
