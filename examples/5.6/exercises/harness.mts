// file: examples/5.6/exercises/harness.mts
// Shared by the six checks (Section 5.6.14): loads the starter, or the solution when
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

export type Served = { base: string; close: () => Promise<void> };

// Boots a Nest app that holds the given controllers and providers (the global bindings
// of Section 5.5.10), on port 0 (a free port).
export async function serve(controllers: (new (...args: never[]) => unknown)[],
  providers: unknown[] = []): Promise<Served> {
  const { Module } = await import("@nestjs/common");
  const { NestFactory } = await import("@nestjs/core");
  class Host {}
  Module({ controllers, providers: providers as never[] })(Host);
  const app = await NestFactory.create(Host, { logger: false, abortOnError: false });
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as { port: number };
  return { base: `http://127.0.0.1:${port}`, close: () => app.close() };
}

// Runs `run` against a server, then closes it, whatever happens.
export async function using<T>(controllers: (new (...args: never[]) => unknown)[],
  run: (base: string) => Promise<T>, providers: unknown[] = []): Promise<T> {
  const server = await serve(controllers, providers);
  try {
    return await run(server.base);
  } finally {
    await server.close();
  }
}

export async function send(url: string, method = "GET", body?: string,
  headers: Record<string, string> = {}):
Promise<{ status: number; text: string; headers: Headers }> {
  const init: RequestInit = { method, headers, signal: AbortSignal.timeout(2000) };
  if (body !== undefined) {
    init.body = body;
    init.headers = { ...headers, "content-type": "application/json" };
  }
  const res = await fetch(url, init);
  return { status: res.status, text: await res.text(), headers: res.headers };
}
