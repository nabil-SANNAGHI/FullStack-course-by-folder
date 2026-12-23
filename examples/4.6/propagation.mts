// file: examples/4.6/propagation.mts
// Two handlers read their own context. Modes, in order: impl table worker thenable
import { AsyncLocalStorage } from "node:async_hooks";
import { pbkdf2 } from "node:crypto";
import { readFile as readFileCb } from "node:fs";
import { readFile } from "node:fs/promises";
import { Readable, Transform, Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { promisify } from "node:util";
import { Worker } from "node:worker_threads";

type Store = { readonly id: string };
const als = new AsyncLocalStorage<Store>();
const seen = (): string => als.getStore()?.id ?? "none";
const modes = process.argv.length > 2 ? process.argv.slice(2) : ["table"];

async function handler(id: string): Promise<string[]> {
  return als.run({ id }, async () => {
    const rows: string[] = [];
    const mark = (name: string): void => void rows.push(`${name}=${seen()}`);
    const wait = (start: (done: () => void) => void): Promise<void> =>
      new Promise((resolve) => start(resolve));
    mark("1 sync start");
    await null;
    mark("2 after await null");
    await sleep(1);
    mark("3 timers/promises sleep");
    await wait((done) => setTimeout(() => (mark("4 setTimeout"), done()), 1));
    await wait((done) => setImmediate(() => (mark("5 setImmediate"), done())));
    await wait((done) => process.nextTick(() => (mark("6 nextTick"), done())));
    await wait((done) => queueMicrotask(() => (mark("7 queueMicrotask"), done())));
    await readFile(import.meta.filename);
    mark("8 fs/promises readFile");
    await wait((done) =>
      readFileCb(import.meta.filename, () => (mark("9 fs.readFile callback"), done())));
    await wait((done) =>
      pbkdf2("pw", "salt", 1, 8, "sha1", () => (mark("10 pbkdf2 callback"), done())));
    const readable = Readable.from(["a", "b"]);
    let chunks = 10;
    readable.on("data", () => mark(`${++chunks} 'data' event`));
    await new Promise((resolve) => readable.on("end", resolve));
    const upper = new Transform({
      transform(chunk, _enc, cb) {
        mark("13 Transform transform");
        cb(null, chunk);
      },
    });
    const sink = (): Writable => new Writable({ write: (_chunk, _enc, cb) => cb() });
    await pipeline(Readable.from(["x"]), upper, sink());
    await pipeline(
      Readable.from(["y"]),
      async function* (source: AsyncIterable<string>) {
        for await (const chunk of source) {
          mark("14 for await in pipeline");
          yield chunk;
        }
      },
      sink(),
    );
    await promisify(setTimeout)(1);
    mark("15 promisify(setTimeout)");
    return rows;
  });
}

for (const mode of modes) {
  if (mode === "table") {
    const [a, b] = await Promise.all([handler("A"), handler("B")]);
    const cells = (row: string): string[] => row.split("=");
    for (const [i, row] of a.entries()) {
      console.log((cells(row)[0] ?? "").padEnd(26), cells(row)[1], cells(b[i] ?? "")[1]);
    }
    const own = (rows: string[], id: string): number =>
      rows.filter((row) => row.endsWith(`=${id}`)).length;
    const [ownA, ownB] = [own(a, "A"), own(b, "B")];
    console.log(`A: ${ownA} of ${a.length} own; B: ${ownB} of ${b.length} own`);
    console.log("outside run:", seen());
  } else if (mode === "worker") {
    const code = `
      const { AsyncLocalStorage } = require("node:async_hooks");
      const { parentPort } = require("node:worker_threads");
      parentPort.postMessage(String(new AsyncLocalStorage().getStore()));`;
    await als.run({ id: "main" }, async () => {
      const worker = new Worker(code, { eval: true });
      worker.on("message", (m) => console.log("worker getStore():", m));
      worker.on("message", () => console.log("'message' handler on main sees:", seen()));
      await new Promise((resolve) => worker.on("exit", resolve));
    });
  } else if (mode === "thenable") {
    const then = (done: (v: string) => void): void => void setTimeout(done, 1, "x");
    const thenable = { then };
    const [a, b] = await Promise.all(
      ["A", "B"].map((id) =>
        als.run({ id }, async () => {
          await thenable;
          return seen();
        }),
      ),
    );
    console.log("custom thenable: A resumed as", a, "and B as", b);
  } else if (mode === "impl") {
    als.run({ id: "x" }, () => {
      const hit = new Error().stack?.match(/node:internal\/async_local_storage\/\w+/);
      console.log("implementation:", hit?.[0] ?? "no match");
    });
  }
}
