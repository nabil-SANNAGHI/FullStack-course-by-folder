// file: examples/5.3/exercises/harness.mts
// Shared by the six checks (Section 5.3.14): loads the starter, or the solution when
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

export async function boots(root: new () => unknown): Promise<boolean> {
  const { NestFactory } = await import("@nestjs/core");
  try {
    const app = await NestFactory.create(root, { logger: false, abortOnError: false });
    await app.init();
    await app.close();
    return true;
  } catch {
    return false;
  }
}
