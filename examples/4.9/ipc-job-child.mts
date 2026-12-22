// file: examples/4.9/ipc-job-child.mts
// Child: starts with an empty context; restores the one the message carries.
import { getContext, withContext, type RequestContext } from "./request-context.mts";

function isJob(m: unknown): m is { job: string; context: RequestContext } {
  const c = (m as { context?: Partial<RequestContext> } | null)?.context;
  return typeof c?.requestId === "string" && typeof c.tenantId === "string";
}

console.log("child context at start:", getContext());
process.on("message", (message: unknown) => {
  if (process.send === undefined || !isJob(message)) return;
  withContext(message.context, () => {
    const line = { requestId: getContext()?.requestId, msg: "summary started" };
    console.log("child log:", JSON.stringify(line));
    process.send?.({ done: true, requestId: getContext()?.requestId });
  });
  process.disconnect?.();
});
