// file: examples/4.9/exercises/ex-exec/exec-bounded.mts
// Exercise 1 (Sections 4.9.2, 4.9.3): run a program with no shell and a limit on time
// and on output. Success: { stdout, stderr }. Failure: exactly one of three errors:
//  - TimeoutError: not finished in `timeoutMs`; the child must be gone afterwards,
//    even one that ignores SIGTERM;
//  - OutputLimitError: more than `maxBytes` bytes on stdout or on stderr;
//  - ExitError: a non-zero exit code, kept in `code`.
// Today there is no limit and every failure is the raw error. Fix it.
import { execFile } from "node:child_process";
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

export async function execBounded(
  file: string,
  args: readonly string[],
  limits: Limits,
): Promise<{ stdout: string; stderr: string }> {
  void limits;
  const { stdout, stderr } = await promisify(execFile)(file, args);
  return { stdout, stderr };
}
