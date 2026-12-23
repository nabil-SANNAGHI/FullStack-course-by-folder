// file: examples/4.11/exercises/ex-readyz/check-readyz.mjs
// Usage (repository root): node examples/4.11/exercises/ex-readyz/check-readyz.mjs
// Solution: SOLUTION=1, same command (checks examples/4.11/solutions/ex-readyz).
import { finish, load, test } from "../harness.mjs";

const { readyzBody } = await load(import.meta.dirname, "readyz.mts");
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

test("ready with nothing failing: 200 ok, keep-alive",
  same(readyzBody("ready", []),
    { status: 200, body: { status: "ok" }, close: false }));
test("starting: 503 and the reason \"starting\", keep-alive",
  same(readyzBody("starting", []),
    { status: 503, body: { status: "unavailable", reasons: ["starting"] },
      close: false }));
test("draining: 503 and the reason \"draining\", Connection: close",
  same(readyzBody("draining", []),
    { status: 503, body: { status: "unavailable", reasons: ["draining"] },
      close: true }));
test("ready with failing checks: 503 and their names in order, keep-alive",
  same(readyzBody("ready", ["db", "queue"]),
    { status: 503, body: { status: "unavailable", reasons: ["db", "queue"] },
      close: false }));
test("failing checks are ignored while starting or draining",
  same(readyzBody("starting", ["db"]).body.reasons, ["starting"]) &&
  same(readyzBody("draining", ["db"]).body.reasons, ["draining"]));
test("the input is not changed, and reasons is a new array", (() => {
  const failing = ["db"];
  const answer = readyzBody("ready", failing);
  return same(failing, ["db"]) && answer.body.reasons !== failing;
})());
test("a ready answer has no reasons key at all",
  !("reasons" in readyzBody("ready", []).body));
finish("starting, ready, draining and failing checks",
  "readyzBody: 503 with reasons unless ready and nothing failing; close when draining");
