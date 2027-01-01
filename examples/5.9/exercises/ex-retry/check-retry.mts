// file: examples/5.9/exercises/ex-retry/check-retry.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-retry. `wait` is a recorder that
// resolves at once: the delays are asserted, never waited.
import { caught, finish, flush, load, test } from "../harness.mts";

type Exercise = typeof import("./retrying.mts");
const { callWithRetry } = await load<Exercise>(import.meta.dirname, "retrying.mts");

const transient = (n: number): Error & { retryable: boolean } =>
  Object.assign(new Error(`down ${n}`), { retryable: true });
// `wait` records the delay and settles one turn of the event loop later, so a caller
// that does not await it is seen: `active` counts the waits still pending. A retry loop
// that never stops is stopped here (no wait is ever needed more than 20 times).
const recorder = () => {
  const delays: number[] = [];
  const box = { active: 0 };
  const wait = async (ms: number): Promise<void> => {
    delays.push(ms);
    if (delays.length > 20) throw new Error("runaway retry");
    box.active += 1;
    await flush();
    box.active -= 1;
  };
  return { delays, wait, box };
};

await test("an answer on the first try: one call, no wait", async () => {
  const r = recorder();
  let calls = 0;
  const out = await callWithRetry(async () => { calls += 1; return "ok"; },
    { attempts: 3, baseDelayMs: 10, wait: r.wait });
  return out === "ok" && calls === 1 && r.delays.length === 0;
});

await test("retryable failures are retried; the waits double", async () => {
  const r = recorder();
  const seen: number[] = [];
  const during: number[] = [];
  const out = await callWithRetry(async (attempt) => {
    seen.push(attempt);
    during.push(r.box.active);
    if (attempt < 4) throw transient(attempt);
    return "fourth";
  }, { attempts: 5, baseDelayMs: 10, wait: r.wait });
  return out === "fourth" && seen.join() === "1,2,3,4"
    && r.delays.join() === "10,20,40" && during.join() === "0,0,0,0";
});

await test("an error that is not retryable is thrown at once", async () => {
  const r = recorder();
  const bad = Object.assign(new Error("no such order"), { retryable: false });
  let calls = 0;
  const got = await caught(callWithRetry(async () => { calls += 1; throw bad; },
    { attempts: 3, baseDelayMs: 10, wait: r.wait }));
  return got === bad && calls === 1 && r.delays.length === 0;
});

await test("only true counts: 'yes', 1, a string and null are not retried", async () => {
  for (const thrown of [Object.assign(new Error("x"), { retryable: "yes" }),
    Object.assign(new Error("y"), { retryable: 1 }), "boom", null, undefined]) {
    const r = recorder();
    let calls = 0;
    const got = await caught(callWithRetry(async () => { calls += 1; throw thrown; },
      { attempts: 3, baseDelayMs: 10, wait: r.wait }));
    if (got !== thrown || calls !== 1 || r.delays.length !== 0) return false;
  }
  return true;
});

await test("the last error is thrown after `attempts` tries; no wait then", async () => {
  const r = recorder();
  const errors = [transient(1), transient(2), transient(3)];
  let calls = 0;
  const got = await caught(callWithRetry(async () => {
    calls += 1;
    throw errors[calls - 1];
  }, { attempts: 3, baseDelayMs: 5, wait: r.wait }));
  return got === errors[2] && calls === 3 && r.delays.join() === "5,10";
});

await test("a retried charge is charged each time (the reason for a key)", async () => {
  const r = recorder();
  let charged = 0;
  await callWithRetry(async (attempt) => {
    charged += 1;
    if (attempt < 3) throw transient(attempt);
    return charged;
  }, { attempts: 3, baseDelayMs: 0, wait: r.wait });
  return charged === 3 && r.delays.join() === "0,0";
});

await test("attempts 1 means no retry; a bad `attempts` is a RangeError", async () => {
  const r = recorder();
  const once = transient(1);
  const got = await caught(callWithRetry(() => Promise.reject(once),
    { attempts: 1, baseDelayMs: 10, wait: r.wait }));
  let calls = 0;
  const bad: unknown[] = [];
  for (const attempts of [0, -1, 1.5, Number.NaN, Infinity, 2 ** 53]) {
    bad.push(await caught(callWithRetry(async () => { calls += 1; return 1; },
      { attempts, baseDelayMs: 10, wait: r.wait })));
  }
  return got === once && r.delays.length === 0 && calls === 0
    && bad.every((e) => e instanceof RangeError);
});

finish("only a retryable error is repeated, with doubling waits",
  "ex-retry: retry a retryable error, at most `attempts` tries, and nothing else");
