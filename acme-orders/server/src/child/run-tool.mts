// file: acme-orders/server/src/child/run-tool.mts
// A bounded runner for an outside program (Section 4.9.11): no shell, a deadline, a
// byte limit and an AbortSignal. Every failure is a ToolError on the existing
// SUPPLIER_UNAVAILABLE code, so no ErrorCode and no STATUS_BY_CODE entry is added.
import { execFile } from "node:child_process";
import type { ExecFileException } from "node:child_process";
import { promisify } from "node:util";
import { AppError } from "acme-orders";

const run = promisify(execFile);

export const TOOL_FAILURES = [
  "timeout",
  "aborted",
  "output-too-large",
  "not-found",
  "exit",
  "signal",
] as const;
export type ToolFailure = (typeof TOOL_FAILURES)[number];

const WHAT: Record<ToolFailure, string> = {
  timeout: "did not finish in time",
  aborted: "was cancelled",
  "output-too-large": "printed more than the byte limit",
  "not-found": "was not found",
  exit: "exited with an error",
  signal: "was killed by a signal",
};

// The message never holds arguments (they may hold a secret); the exit code or the
// signal is in `cause`. Only a timeout is worth repeating (Section 4.9.3).
export class ToolError extends AppError<"SUPPLIER_UNAVAILABLE"> {
  name = "ToolError";
  readonly reason: ToolFailure;

  constructor(reason: ToolFailure, subject: string, cause: unknown) {
    super("SUPPLIER_UNAVAILABLE", `${subject} ${WHAT[reason]}`, {
      cause,
      retryable: reason === "timeout",
    });
    this.reason = reason;
  }
}

export interface RunToolOptions {
  readonly timeoutMs: number;
  readonly maxBuffer: number; // bytes kept from stdout and from stderr
  readonly signal?: AbortSignal;
}

export interface ToolOutput {
  readonly stdout: string;
  readonly stderr: string;
}

// @types/node 26.6.6 does not declare `timedOut` (TS2339 on `error.timedOut`):
// the field is added by intersection, as in Section 4.9.3.
type Failed = ExecFileException & { readonly timedOut?: boolean };

function classify(error: Failed): ToolFailure | undefined {
  if (error.name === "AbortError") return "aborted";
  if (error.code === "ERR_CHILD_PROCESS_STDIO_MAXBUFFER") return "output-too-large";
  if (error.code === "ENOENT") return "not-found";
  if (error.timedOut === true) return "timeout";
  if (typeof error.code === "number") return "exit";
  if (typeof error.signal === "string") return "signal";
  return undefined;
}

export async function runTool(
  file: string,
  args: readonly string[],
  options: RunToolOptions,
): Promise<ToolOutput> {
  const call = run(file, args, {
    timeout: options.timeoutMs,
    killSignal: "SIGKILL", // a child may ignore SIGTERM (Section 4.9.3)
    maxBuffer: options.maxBuffer,
    signal: options.signal,
  });
  // execFile's own abort sends SIGTERM whatever killSignal says (Section 4.9.11):
  // a child that ignores it would outlive the call, so the abort also sends SIGKILL.
  const stop = (): void => void call.child.kill("SIGKILL");
  options.signal?.addEventListener("abort", stop, { once: true });
  if (options.signal?.aborted === true) stop();
  try {
    const { stdout, stderr } = await call;
    return { stdout, stderr };
  } catch (error) {
    const reason = Error.isError(error) ? classify(error as Failed) : undefined;
    if (reason === undefined) throw error; // not an outside-program failure: a bug
    throw new ToolError(reason, file, error);
  } finally {
    options.signal?.removeEventListener("abort", stop);
  }
}
