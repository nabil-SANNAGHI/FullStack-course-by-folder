// file: examples/5.8/exercises/harness.mts
// Shared by the six checks (Section 5.8.14): loads the starter, or the solution when
// SOLUTION=1, runs each test (a throw is a failed test, with its first message line),
// and ends the process by itself, so a leaked timer or server cannot hang it. The
// checks run compiled (Section 5.3.3): `load` imports the .mjs next to the check.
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
