// file: examples/4.5/exercises/ex-lock/hold-lock.mjs
// Helper for check-lock.mjs: a second process that opens the store, says "ready" and
// holds it until standard input closes (or it is killed).
import { pathToFileURL } from "node:url";

const [, , module, dir] = process.argv;
const { openLockedStore } = await import(pathToFileURL(module).href);
const store = await openLockedStore(dir);
console.log("ready");
process.stdin.resume();
process.stdin.on("end", async () => {
  await store.close();
});
