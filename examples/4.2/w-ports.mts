// file: examples/4.2/w-ports.mts (the worker: answers on the port it was given)
import { threadId, workerData } from "node:worker_threads";
import type { MessagePort } from "node:worker_threads";

const port = (workerData as { port: MessagePort }).port;
port.on("message", (text: string) => {
  port.postMessage(`worker ${threadId} echoes ${text}`);
  port.close();
});
