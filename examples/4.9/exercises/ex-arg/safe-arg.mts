// file: examples/4.9/exercises/ex-arg/safe-arg.mts
// Exercise 3 (Section 4.9.4): a name from a request goes into a program's arguments.
//  - safeArg(value) returns the value when it is one or more of A-Z a-z 0-9 . _ -
//    (the whole text, `^[A-Za-z0-9._-]+$`) AND does not start with "-"; otherwise it
//    throws a TypeError.
//  - toolArgs(name) is the argument list for the program: "--" (end of options), then
//    the checked name.
// showName (given) runs a child with those arguments through execFile, no shell.
// Today every text is accepted and "--" is missing. Fix both.
import { execFile } from "node:child_process";
import { promisify } from "node:util";

export function safeArg(value: string): string {
  return value;
}

export function toolArgs(name: string): string[] {
  return [safeArg(name)];
}

// The child prints the arguments it received after the script, as JSON.
const SCRIPT = "console.log(JSON.stringify(process.argv.slice(1)))";

export async function showName(name: string): Promise<string[]> {
  const args = ["-e", SCRIPT, ...toolArgs(name)];
  const { stdout } = await promisify(execFile)(process.execPath, args);
  return JSON.parse(stdout) as string[];
}
