// file: examples/5.5/exercises/ex-deadline/check-deadline.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-deadline.
import { setTimeout as sleep } from "node:timers/promises";
import { finish, load, send, test, using } from "../harness.mts";

type Exercise = typeof import("./deadline.mts");
const { Slow, work } = await load<Exercise>(import.meta.dirname, "deadline.mjs");

await test("a slow handler answers 503 with the code TIMEOUT", () =>
  using([Slow], async (base) => {
    const res = await send(`${base}/slow`);
    return res.status === 503 && res.text === '{"error":{"code":"TIMEOUT"}}';
  }));
await test("the handler had not finished at the 503, and finished late", () =>
  using([Slow], async (base) => {
    await sleep(200); // the handler of the test above is still running
    work.started = 0;
    work.finished = 0;
    await send(`${base}/slow`);
    const early = [work.started, work.finished];
    await sleep(250);
    return early.join() === "1,0" && work.finished === 1;
  }));
await test("a 60 ms handler is cut too (503)", () =>
  using([Slow], async (base) => (await send(`${base}/slow/medium`)).status === 503));
await test("a fast handler answers 200 with its own body", () =>
  using([Slow], async (base) => {
    const res = await send(`${base}/slow/fast`);
    return res.status === 200 && res.text === '{"done":true}';
  }));
await test("another error passes through (404, not 503)", () =>
  using([Slow], async (base) => (await send(`${base}/slow/gone`)).status === 404));
finish(
  "503 TIMEOUT at 30 ms; the handler finished late; other errors pass",
  "ex-deadline: timeout(30), TimeoutError to 503, then watch the late finish",
);
