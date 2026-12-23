// file: examples/4.6/exercises/ex-extend/check-extend.mjs
// Usage (repository root): node examples/4.6/exercises/ex-extend/check-extend.mjs
// Solution: SOLUTION=1, same command (checks examples/4.6/solutions/ex-extend).
import { setImmediate as tick } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-extend` : here;
const { extendContext, runFrame, currentFrame } = await import(
  pathToFileURL(`${dir}/extend.mts`).href
);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};

// One request: the child sees parent + span; the parent is untouched.
const request = (id) =>
  runFrame({ requestId: id }, async () => {
    const parent = currentFrame();
    const before = JSON.stringify(parent);
    const inner = await extendContext({ spanId: `span-${id}` }, async () => {
      await tick();
      const mid = { ...currentFrame() };
      const nested = await extendContext({ spanId: `child-${id}` }, async () => {
        await tick();
        return { ...currentFrame() };
      });
      await tick();
      return { mid, nested, after: { ...currentFrame() } };
    });
    await tick();
    return {
      id,
      inner,
      parentSame: currentFrame() === parent && JSON.stringify(parent) === before,
    };
  });

const results = await Promise.all(["r1", "r2", "r3"].map(request));
const good = (pick) => results.every((r) => pick(r));
test("the child sees the parent's requestId and its own spanId",
  good((r) => r.inner.mid.requestId === r.id && r.inner.mid.spanId === `span-${r.id}`));
test("a nested child replaces the spanId, keeps the requestId",
  good((r) => r.inner.nested.spanId === `child-${r.id}`
    && r.inner.nested.requestId === r.id));
test("after the nested call the outer child is back to its span",
  good((r) => r.inner.after.spanId === `span-${r.id}`));
test("the parent frame has no spanId and is the same object",
  good((r) => r.parentSame));
test("three concurrent requests never saw each other's ids",
  new Set(results.map((r) => r.inner.mid.spanId)).size === 3);

// No parent: the child still works, and nothing leaks outside.
const bare = await extendContext({ spanId: "solo" }, async () => {
  await tick();
  return { ...currentFrame() };
});
test("with no parent frame the child is just the fields", bare.spanId === "solo");
test("and nothing is left outside afterwards", currentFrame() === undefined);

if (ok) console.log("PASS: a child frame over the parent, the parent untouched");
else {
  console.log("FAIL: run the callback in a new frame: { ...parent, ...fields }");
  process.exitCode = 1;
}
