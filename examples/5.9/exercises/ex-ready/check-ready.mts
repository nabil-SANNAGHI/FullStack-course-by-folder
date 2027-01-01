// file: examples/5.9/exercises/ex-ready/check-ready.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-ready. A gate is the deadline;
// no timer and no port.
import { caught, finish, flush, gate, load, test } from "../harness.mts";

type Exercise = typeof import("./readiness.mts");
const { readiness } = await load<Exercise>(import.meta.dirname, "readiness.mts");

let unhandled = 0;
process.on("unhandledRejection", () => { unhandled += 1; });
const never = new Promise<never>(() => {});
const refused = (): Error => new Error("connect ECONNREFUSED");

await test("an answer before the deadline is up, and ping ran once", async () => {
  let calls = 0;
  const verdict = await readiness(async () => { calls += 1; return "pong"; }, never);
  return verdict === "up" && calls === 1;
});

await test("the deadline first is down: timeout", async () => {
  const held = gate();
  const late = gate();
  const work = readiness(() => held.opened, late.opened);
  late.open();
  return (await work) === "down: timeout";
});

await test("a ping that fails after the deadline is not unhandled", async () => {
  const late = gate();
  let fail = (): void => {};
  const ping = new Promise<void>((_, reject) => { fail = () => reject(refused()); });
  const work = readiness(() => ping, late.opened);
  late.open();
  const verdict = await work;
  fail();
  await flush();
  await flush();
  return verdict === "down: timeout" && unhandled === 0;
});

await test("a refused connection is down: refused", async () => {
  return (await readiness(() => Promise.reject(refused()), never)) === "down: refused";
});

await test("a ping that throws at once is judged like one that rejects", async () => {
  const verdict = await readiness(() => { throw refused(); }, never);
  return verdict === "down: refused";
});

await test("any other error is rethrown as it is", async () => {
  const bug = new Error("database password is hunter2");
  const got = await caught(readiness(() => Promise.reject(bug), never));
  return got === bug;
});

await test("only ECONNREFUSED is a refusal: other errors are bugs", async () => {
  const policy = new Error("request REFUSED by policy");
  const reset = new Error("read ECONNRESET");
  return (await caught(readiness(() => Promise.reject(policy), never))) === policy
    && (await caught(readiness(() => Promise.reject(reset), never))) === reset;
});

await test("a rejection that is not an Error is rethrown, not read", async () => {
  const got = await caught(readiness(() => Promise.reject("ECONNREFUSED"), never));
  return got === "ECONNREFUSED";
});

await test("an answer already there beats a deadline already passed", async () => {
  const done = Promise.resolve();
  return (await readiness(() => Promise.resolve("pong"), done)) === "up";
});

finish("one ping, one deadline: up, down: timeout, down: refused",
  "ex-ready: the readiness verdict of one ping against a deadline");
