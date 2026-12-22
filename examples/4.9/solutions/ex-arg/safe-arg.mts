// file: examples/4.9/solutions/ex-arg/safe-arg.mts
// Solution of exercise 3 (answer key: Section 4.9.16).
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const SAFE = /^[A-Za-z0-9._-]+$/;

export function safeArg(value: string): string {
  if (!SAFE.test(value) || value.startsWith("-")) {
    throw new TypeError("not a safe argument");
  }
  return value;
}

export function toolArgs(name: string): string[] {
  return ["--", safeArg(name)];
}

// The child prints the arguments it received after the script, as JSON.
const SCRIPT = "console.log(JSON.stringify(process.argv.slice(1)))";

export async function showName(name: string): Promise<string[]> {
  const args = ["-e", SCRIPT, ...toolArgs(name)];
  const { stdout } = await promisify(execFile)(process.execPath, args);
  return JSON.parse(stdout) as string[];
}
