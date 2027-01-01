// file: examples/5.9/exercises/ex-deadline/check-deadline.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-deadline. The clock is a number
// the check holds: no real time is read or waited.
import { caught, finish, load, test } from "../harness.mts";

type Exercise = typeof import("./deadline.mts");
const { CodedError, withDeadline } =
  await load<Exercise>(import.meta.dirname, "deadline.mts");

const setup = (time: number) => {
  const calls: { payload: string; remaining: number }[] = [];
  let reads = 0;
  const handle = withDeadline(async (payload: string, remaining: number) => {
    calls.push({ payload, remaining });
    return `done ${payload}`;
  }, () => { reads += 1; return time; });
  return { calls, handle, reads: () => reads };
};
const codeOf = async (work: Promise<unknown>): Promise<unknown> => {
  const got = await caught(work);
  return got instanceof CodedError ? got.code : got;
};

await test("before the deadline the handler runs, with the time left", async () => {
  const s = setup(1_000);
  const out = await s.handle({ meta: { expiresAt: 1_750 }, payload: "a" });
  return out === "done a" && s.calls.length === 1 && s.calls[0]?.remaining === 750;
});

await test("at the deadline, and after it, the message is refused unread", async () => {
  const at = setup(1_000);
  const past = setup(1_000);
  const codes = [await codeOf(at.handle({ meta: { expiresAt: 1_000 }, payload: "a" })),
    await codeOf(past.handle({ meta: { expiresAt: 999 }, payload: "a" }))];
  return codes.map(String).join() === "DEADLINE_EXCEEDED,DEADLINE_EXCEEDED"
    && at.calls.length === 0 && past.calls.length === 0;
});

await test("one ms left still runs; the refusal is a named CodedError", async () => {
  const s = setup(1_000);
  const out = await s.handle({ meta: { expiresAt: 1_001 }, payload: "a" });
  const got = await caught(s.handle({ meta: { expiresAt: 1_000 }, payload: "b" }));
  return out === "done a" && s.calls[0]?.remaining === 1
    && got instanceof CodedError && got.name === "CodedError";
});

await test("the clock is read once per message", async () => {
  const s = setup(1_000);
  await s.handle({ meta: { expiresAt: 5_000 }, payload: "a" });
  await codeOf(s.handle({ meta: { expiresAt: 1 }, payload: "b" }));
  return s.reads() === 2;
});

await test("no expiresAt means no deadline: Infinity left, clock unread", async () => {
  const s = setup(1_000);
  await s.handle({ payload: "a" });
  await s.handle({ meta: {}, payload: "b" });
  const left = s.calls.map((c) => c.remaining).join();
  return left === "Infinity,Infinity" && s.reads() === 0;
});

await test("an expiresAt that is not a finite number is INVALID_INPUT", async () => {
  const s = setup(1_000);
  const codes: unknown[] = [];
  for (const expiresAt of ["5000", null, Number.NaN, Infinity, -Infinity, {}, true]) {
    codes.push(await codeOf(s.handle({ meta: { expiresAt }, payload: "a" })));
  }
  return codes.every((c) => c === "INVALID_INPUT") && s.calls.length === 0;
});

await test("an error of the handler is not changed or hidden", async () => {
  const boom = new Error("database is down");
  const handle = withDeadline(async () => { throw boom; }, () => 0);
  const got = await caught(handle({ meta: { expiresAt: 10 }, payload: "a" }));
  return got === boom;
});

await test("the refusal names a code and keeps the payload out of its text", async () => {
  const s = setup(1_000);
  const got = await caught(s.handle({ meta: { expiresAt: 1 }, payload: "card-4111" }));
  return got instanceof CodedError && !got.message.includes("card-4111");
});

finish("a message past its expiresAt is refused; the others see the time left",
  "ex-deadline: refuse an expired message, pass the remaining time to the handler");
