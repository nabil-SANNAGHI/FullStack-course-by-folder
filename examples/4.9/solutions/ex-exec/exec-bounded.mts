// file: examples/4.9/solutions/ex-exec/exec-bounded.mts
// Solution of exercise 1 (answer key: Section 4.9.16).
import { execFile } from "node:child_process";
import type { ExecFileException } from "node:child_process";
import { promisify } from "node:util";

export class TimeoutError extends Error {
  name = "TimeoutError";
}
export class OutputLimitError extends Error {
  name = "OutputLimitError";
}
export class ExitError extends Error {
  name = "ExitError";
  code: number;
  constructor(code: number) {
    super(`exited with code ${code}`);
    this.code = code;
  }
}

export interface Limits {
  readonly maxBytes: number;
  readonly timeoutMs: number;
}

// @types/node does not declare `timedOut` (Section 4.9.3): added by intersection.
type Failed = ExecFileException & { readonly timedOut?: boolean };

export async function execBounded(
  file: string,
  args: readonly string[],
  limits: Limits,
): Promise<{ stdout: string; stderr: string }> {
  try {
    const { stdout, stderr } = await promisify(execFile)(file, args, {
      timeout: limits.timeoutMs,
      killSignal: "SIGKILL", // a child may ignore SIGTERM
      maxBuffer: limits.maxBytes,
    });
    return { stdout, stderr };
  } catch (error) {
    const failed = error as Failed;
    if (failed.code === "ERR_CHILD_PROCESS_STDIO_MAXBUFFER") {
      throw new OutputLimitError(`more than ${limits.maxBytes} bytes`, { cause: error });
    }
    if (failed.timedOut === true) {
      throw new TimeoutError(`not finished in ${limits.timeoutMs} ms`, { cause: error });
    }
    if (typeof failed.code === "number") throw new ExitError(failed.code);
    throw error;
  }
}
