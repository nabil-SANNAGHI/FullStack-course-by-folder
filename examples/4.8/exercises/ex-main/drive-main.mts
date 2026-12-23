// file: examples/4.8/exercises/ex-main/drive-main.mts
// Usage: node drive-main.mts <path of main.mts> <case>   (check-main.sh runs it)
// Cases: ok, config, crash, sync, string, late. It builds a logger whose writes take
// 20 ms, runs `runMain`, and prints what happened: the LOG lines, the value of the
// exit code when `runMain` returns, and the 'exit' event.
import { pathToFileURL } from "node:url";
import type * as Main from "./main.mts";

const [modulePath, name] = process.argv.slice(2);
if (modulePath === undefined || name === undefined) throw new Error("usage: see file");
const { runMain, ConfigError }: typeof Main = await import(
  pathToFileURL(modulePath).href
);

let errors = 0;
let flushes = 0;
let written = 0;
const pending = new Set<Promise<void>>();
const logger: Main.MainLogger = {
  error(msg, fields) {
    errors += 1;
    const what = Error.isError(fields?.["error"])
      ? fields["error"].name
      : typeof fields?.["error"];
    const write = new Promise<void>((resolve) => {
      setTimeout(() => {
        written += 1;
        console.log("LOG", msg, what);
        resolve();
      }, 20);
    });
    pending.add(write);
  },
  async flush() {
    flushes += 1;
    await Promise.all(pending);
  },
};

const cases: Record<string, () => void | Promise<void>> = {
  ok: async () => {},
  config: async () => {
    throw new ConfigError(["PORT"]);
  },
  crash: async () => {
    throw new TypeError("x is undefined");
  },
  sync: () => {
    throw new RangeError("thrown before any await");
  },
  string: async () => {
    throw "boom"; // not an Error
  },
  late: async () => {
    setTimeout(() => console.log("TIMER ran"), 150);
    throw new ConfigError(["PORT"]);
  },
};

process.on("exit", (code) => {
  console.log(`EXIT code=${code} errors=${errors} flushes=${flushes} written=${written}`);
});
const main = cases[name];
if (main === undefined) throw new Error(`unknown case ${name}`);
await runMain(main, { logger });
console.log(`RETURNED code=${process.exitCode ?? 0} written=${written}`);
