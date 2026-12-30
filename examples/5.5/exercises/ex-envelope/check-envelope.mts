// file: examples/5.5/exercises/ex-envelope/check-envelope.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-envelope.
import { finish, load, send, test, using } from "../harness.mts";

type Exercise = typeof import("./envelope.mts");
const { Items, handled } = await load<Exercise>(import.meta.dirname, "envelope.mjs");

const get = (base: string, headers: Record<string, string> = {}) =>
  send(`${base}/items`, "GET", undefined, headers);

await test("Envelope wraps the handler's value in { data }", () =>
  using([Items], async (base) => {
    handled.calls = 0;
    const res = await get(base);
    return res.status === 200 && res.text === '{"data":[{"id":"I-1"}]}'
      && handled.calls === 1;
  }));
await test("x-cache-only: 1 answers { stale: true }, unwrapped", () =>
  using([Items], async (base) => {
    const res = await get(base, { "x-cache-only": "1" });
    return res.status === 200 && res.text === '{"stale":true}';
  }));
await test("a stale answer never calls the handler", () =>
  using([Items], async (base) => {
    handled.calls = 0;
    await get(base, { "x-cache-only": "1" });
    return handled.calls === 0;
  }));
await test("another header value lets the request through", () =>
  using([Items], async (base) => {
    handled.calls = 0;
    const res = await get(base, { "x-cache-only": "0" });
    return res.text === '{"data":[{"id":"I-1"}]}' && handled.calls === 1;
  }));
finish(
  "the envelope wraps; the stale answer short-circuits before the handler",
  "ex-envelope: map to { data }, and answer without calling handle()",
);
