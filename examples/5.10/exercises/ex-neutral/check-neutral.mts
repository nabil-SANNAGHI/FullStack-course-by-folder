// file: examples/5.10/exercises/ex-neutral/check-neutral.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-neutral.
import { finish, load, test } from "../harness.mts";

type Exercise = typeof import("./filter.mts");
const { neutralCatch } = await load<Exercise>(import.meta.dirname, "filter.mts");

// A response that refuses to be touched: any property read is a failure.
const untouchable = (): object => new Proxy({}, {
  get(_target, key) { throw new Error(`the filter read response.${String(key)}`); },
});

function recorder() {
  const calls: string[] = [];
  const seen: unknown[] = [];
  const adapter = {
    setHeader(response: unknown, name: string, value: string): void {
      seen.push(response);
      calls.push(`header ${name}=${value}`);
    },
    reply(response: unknown, body: unknown, status?: number): void {
      seen.push(response);
      calls.push(`reply ${status} ${JSON.stringify(body)}`);
    },
  };
  return { adapter, calls, seen };
}

await test("a 418: the header, then the reply", () => {
  const r = recorder();
  neutralCatch(r.adapter, { getStatus: () => 418 }, untouchable());
  return r.calls.join(" | ")
    === `header x-by=neutral | reply 418 {"error":{"code":"HTTP_418"}}`;
});

await test("a 404: the status and the code follow the failure", () => {
  const r = recorder();
  neutralCatch(r.adapter, { getStatus: () => 404 }, untouchable());
  return r.calls[1] === `reply 404 {"error":{"code":"HTTP_404"}}`;
});

await test("the response object is the one handed over", () => {
  const r = recorder();
  const response = untouchable();
  neutralCatch(r.adapter, { getStatus: () => 400 }, response);
  return r.seen.length === 2 && r.seen.every((s) => s === response);
});

await test("one header call and one reply call, nothing else", () => {
  const r = recorder();
  neutralCatch(r.adapter, { getStatus: () => 500 }, untouchable());
  return r.calls.length === 2 && r.calls[0]?.startsWith("header ") === true
    && r.calls[1]?.startsWith("reply ") === true;
});

await test("the failure is asked for its status once", () => {
  const r = recorder();
  let asked = 0;
  neutralCatch(r.adapter, { getStatus: () => { asked += 1; return 409; } }, {});
  return asked === 1 && r.calls[1]?.startsWith("reply 409") === true;
});

await test("two different adapters see the same header, status and body", () => {
  const a = recorder();
  const b = recorder();
  neutralCatch(a.adapter, { getStatus: () => 403 }, {});
  neutralCatch(b.adapter, { getStatus: () => 403 }, { other: true });
  return a.calls.join() === b.calls.join();
});

finish("the header and the reply go through the adapter, and only through it",
  "ex-neutral: a filter that writes through the adapter, never the response");
