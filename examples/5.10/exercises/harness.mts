// file: examples/5.10/exercises/harness.mts
// Shared by the six checks (Section 5.10.14): loads the starter, or the solution when
// SOLUTION=1, runs each test (a throw is a failed test, with its first message line),
// and ends the process by itself. No check opens a port or waits for a clock: a gate
// or an injected function stands in for every deadline and delay.
import { basename } from "node:path";
import { pathToFileURL } from "node:url";

let ok = true;
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

export async function load<T>(dir: string, file: string): Promise<T> {
  const solution = process.env["SOLUTION"] === "1";
  const base = solution ? `${dir}/../../solutions/${basename(dir)}` : dir;
  return (await import(pathToFileURL(`${base}/${file}`).href)) as T;
}

export async function test(name: string, run: () => boolean | Promise<boolean>) {
  let pass = false;
  let why = "";
  try {
    pass = (await run()) === true;
  } catch (error) {
    why = ` (${((error as Error).message ?? "").split("\n")[0]})`;
  }
  console.log(`${pass ? "ok  " : "FAIL"} ${name}${why}`);
  ok &&= pass;
}

export function finish(passLine: string, failLine: string): never {
  console.log(ok ? `PASS: ${passLine}` : `FAIL: ${failLine}`);
  process.exit(ok ? 0 : 1);
}

// A promise gate: `opened` resolves when `open()` is called. No timer is involved.
export function gate(): { opened: Promise<void>; open: () => void } {
  let open = (): void => {};
  const opened = new Promise<void>((resolve) => { open = resolve; });
  return { opened, open };
}

// One turn of the event loop (a check phase, not a clock): everything already
// settled has run its continuations afterwards.
export const flush = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

// The value a promise rejects with, or a marker object when it resolves.
export const NONE = Symbol("resolved");
export async function caught(work: Promise<unknown>): Promise<unknown> {
  try { await work; return NONE; } catch (error: unknown) { return error; }
}
