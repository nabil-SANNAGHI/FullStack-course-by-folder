// file: examples/4.9/start-cost.mts
// Sample: time to the first message and resident set size (VmRSS from /proc, Linux
// only) of one idle worker thread against one idle forked child. Run it with
// `env -u NODE_OPTIONS` so the sandbox heap option does not apply. Bounded to 10 s.
import { fork } from "node:child_process";
import { readFileSync } from "node:fs";
import { once } from "node:events";
import { isMainThread, parentPort, Worker } from "node:worker_threads";

const mib = (pid: number | "self"): number => {
  const text = readFileSync(`/proc/${pid}/status`, "utf8");
  return Number(/VmRSS:\s+(\d+) kB/.exec(text)?.[1]) / 1024;
};

if (!isMainThread) {
  parentPort?.postMessage("ready");
} else if (process.argv[2] === "child") {
  process.send?.("ready");
  setInterval(() => undefined, 1000);
} else {
  const limit = AbortSignal.timeout(10_000);
  const before = mib("self");
  const t0 = performance.now();
  const worker = new Worker(new URL(import.meta.url));
  await once(worker, "message", { signal: limit });
  const threadMs = performance.now() - t0;
  const threadRss = mib("self") - before;
  await worker.terminate();

  const t1 = performance.now();
  const child = fork(new URL(import.meta.url).pathname, ["child"]);
  await once(child, "message", { signal: limit });
  const childMs = performance.now() - t1;
  const childRss = mib(child.pid as number);
  child.kill("SIGKILL");
  await once(child, "exit", { signal: limit });
  console.log(`worker thread: ${Math.round(threadMs)} ms, +${Math.round(threadRss)} MiB`);
  console.log(`forked child:  ${Math.round(childMs)} ms, ${Math.round(childRss)} MiB`);
}
