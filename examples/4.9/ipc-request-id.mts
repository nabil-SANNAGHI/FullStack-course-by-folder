// file: examples/4.9/ipc-request-id.mts
// Parent: has a request id in its context, forks a child that has none, and sends the
// id inside the message.
import { fork } from "node:child_process";
import { getContext, withContext } from "./request-context.mts";

const child = fork(new URL("./ipc-job-child.mts", import.meta.url));
const timer = setTimeout(() => child.kill(), 10_000);
const reply = new Promise((resolve) => child.once("message", resolve));

withContext({ requestId: "req-42", tenantId: "acme" }, () => {
  console.log("parent context:", JSON.stringify(getContext()));
  child.send({ job: "summary", context: getContext() });
});
console.log("parent got:", JSON.stringify(await reply));
clearTimeout(timer);
child.kill();
