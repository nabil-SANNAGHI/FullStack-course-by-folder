// file: acme-orders/server/src/child/run-summary.mts
// The parent side of the summary job (Section 4.9.11): fork it with a deadline and an
// AbortSignal, send the request, and turn the reply or the end of the child into a
// result or a ToolError.
import { fork } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { ToolError } from "./run-tool.mts";
import type { ToolFailure } from "./run-tool.mts";
import type { SummaryReply, SummaryRequest } from "./summary-process.mts";

const CHILD = new URL("./summary-process.mts", import.meta.url);

// @types/node 26.6.6 declares no `timedOut` on ChildProcess (TS2339): see Section 4.9.3.
type Forked = ChildProcess & { readonly timedOut?: boolean };

export interface RunSummaryOptions {
  readonly timeoutMs: number;
  readonly signal?: AbortSignal;
  readonly onSpawn?: (child: ChildProcess) => void; // for a supervisor or a test
}

function isReply(message: unknown): message is SummaryReply {
  if (typeof message !== "object" || message === null) return false;
  const m = message as Partial<Record<keyof SummaryReply, unknown>>;
  return typeof m.requestId === "string" && m.counts instanceof Map;
}

export function runSummary(
  dir: string,
  requestId: string,
  options: RunSummaryOptions,
): Promise<SummaryReply> {
  return new Promise((resolve, reject) => {
    const child: Forked = fork(CHILD, [], {
      serialization: "advanced",
      stdio: ["ignore", "ignore", "ignore", "ipc"], // the child's output is dropped
      timeout: options.timeoutMs,
      killSignal: "SIGKILL",
      signal: options.signal,
    });
    let reply: SummaryReply | undefined;
    let aborted = false;
    child.on("message", (message: unknown) => {
      if (isReply(message)) reply = message;
    });
    child.on("error", (error) => {
      aborted = error.name === "AbortError";
    });
    // `close`, not `exit`: every message has been read when it fires (Section 4.9.2).
    child.on("close", (code, signal) => {
      if (reply !== undefined) return resolve(reply);
      let reason: ToolFailure = "exit";
      if (aborted) reason = "aborted";
      else if (child.timedOut === true) reason = "timeout";
      else if (signal !== null) reason = "signal";
      reject(new ToolError(reason, "summary job", { code, signal }));
    });
    const request: SummaryRequest = { dir, requestId };
    child.send(request, (error) => {
      if (error !== null) child.kill("SIGKILL");
    });
    options.onSpawn?.(child);
  });
}
