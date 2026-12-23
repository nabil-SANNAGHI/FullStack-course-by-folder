// file: examples/4.6/hooks.mts
// The legacy async_hooks layer. Run it with one mode: ids, count, throw or console.
import { createHook, executionAsyncId, executionAsyncResource } from "node:async_hooks";
import { readFile } from "node:fs";

const mode = process.argv[2] ?? "ids";
if (mode === "ids") {
  console.log("top level has an id:", executionAsyncId() > 0);
  void Promise.resolve().then(() => {
    console.log("promise callback has an id:", executionAsyncId() > 0);
  });
  setTimeout(() => {
    console.log("timer resource:", executionAsyncResource().constructor.name);
  }, 1);
} else if (mode === "count") {
  const counts: Record<string, number> = {};
  const hook = createHook({
    init: (_id, type) => void (counts[type] = (counts[type] ?? 0) + 1),
  });
  hook.enable();
  void Promise.resolve().then(() => undefined);
  readFile(import.meta.filename, () => {
    setTimeout(() => {
      hook.disable();
      const { FSREQCALLBACK, Timeout, PROMISE } = counts;
      console.log({ FSREQCALLBACK, Timeout, promisesSeen: (PROMISE ?? 0) > 0 });
    }, 1);
  });
} else if (mode === "throw") {
  process.on("uncaughtException", () => console.log("uncaughtException ran"));
  createHook({
    init() {
      throw new Error("hook failed");
    },
  }).enable();
  setTimeout(() => console.log("timer ran"), 1);
} else {
  createHook({ init: () => console.log("init ran") }).enable();
  console.log("first line");
}
