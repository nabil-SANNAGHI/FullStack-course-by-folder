// file: examples/4.2/w-job.mts (a worker: spin for the asked ms, reply with thread id)
import { parentPort, threadId } from "node:worker_threads";

const port = parentPort;
if (port === null) throw new Error("run this file as a worker");

port.on("message", (msg: { id: number; data: number }) => {
  if (msg.data < 0) throw new Error("bad job"); // not caught: the worker crashes
  const end = Date.now() + msg.data;
  while (Date.now() < end) { /* spin: stands in for pricing work */ }
  port.postMessage({ id: msg.id, result: threadId });
});
