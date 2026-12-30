// file: examples/5.4/exercises/ex-export/check-export.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-export.
import { Readable } from "node:stream";
import { finish, load, send, test, using } from "../harness.mts";

type Exercise = typeof import("./export.mts");
const { Exports, rows } = await load<Exercise>(import.meta.dirname, "export.mjs");
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

await test("two rows answer 200, NDJSON, one line per row", () =>
  using([Exports], async (base) => {
    const res = await send(`${base}/export`);
    return res.status === 200
      && res.headers.get("content-type")?.startsWith("application/x-ndjson") === true
      && res.text === '{"ref":"PO-1"}\n{"ref":"PO-2"}\n';
  }));
await test("an endless source: the first line arrives, an abort destroys the source",
  () => using([Exports], async (base) => {
    let source!: Readable;
    rows.open = () => (source = new Readable({
      objectMode: true,
      read() { setImmediate(() => this.push({ ref: "PO-x" })); },
    }));
    const leave = new AbortController();
    const signal = AbortSignal.any([leave.signal, AbortSignal.timeout(3000)]);
    const res = await fetch(`${base}/export`, { signal });
    const first = await res.body!.getReader().read();
    if (first.value === undefined) return false;
    // not `once`: it rejects when the source closes with an error event
    const closed = new Promise((resolve) => source.once("close", resolve));
    leave.abort();
    await Promise.race([closed, wait(3000)]);
    return source.destroyed;
  }));
await test("a source that fails after the first row: the body fails, not ends", () =>
  using([Exports], async (base) => {
    rows.open = () => Readable.from((async function* () {
      yield { ref: "PO-1" };
      throw new Error("disk read failed");
    })());
    const res = await fetch(`${base}/export`, { signal: AbortSignal.timeout(2000) });
    const reader = res.body!.getReader();
    try {
      while (!(await reader.read()).done) { /* drain */ }
      return false;
    } catch {
      return true;
    }
  }));
await test("the server still answers the next request", () =>
  using([Exports], async (base) => {
    rows.open = () => Readable.from([{ ref: "PO-9" }]);
    return (await send(`${base}/export`)).text === '{"ref":"PO-9"}\n';
  }));
finish(
  "the export streams, stops with the client and fails closed",
  "ex-export: stream with StreamableFile, destroy on abort, fail on a source error",
);
