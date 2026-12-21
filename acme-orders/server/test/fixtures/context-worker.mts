// file: acme-orders/server/test/fixtures/context-worker.mts
// Reports the request context this worker thread can see.
import { parentPort } from "node:worker_threads";
import { getContext } from "../../src/context/request-context.mts";

const port = parentPort;
if (port === null) throw new Error("run this file as a worker thread");
port.postMessage(getContext() ?? null);
