// file: examples/5.4/exercises/ex-accepted/check-accepted.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-accepted.
import { finish, load, send, test, using } from "../harness.mts";

type Exercise = typeof import("./accepted.mts");
const { Jobs, Forgot, forgotOutcome } =
  await load<Exercise>(import.meta.dirname, "accepted.mjs");

const answer = (base: string) => send(`${base}/jobs`, "POST");
await test("POST /jobs answers 202", () =>
  using([Jobs], async (base) => (await answer(base)).status === 202));
await test("POST /jobs sets Location: /jobs/J-1", () =>
  using([Jobs], async (base) =>
    (await answer(base)).headers.get("location") === "/jobs/J-1"));
await test("POST /jobs still sends the body {\"id\":\"J-1\"}", () =>
  using([Jobs], async (base) => (await answer(base)).text === '{"id":"J-1"}'));
await test("the prediction matches what POST /forgot does", () =>
  using([Forgot], async (base) => {
    const res = await fetch(`${base}/forgot`, {
      method: "POST",
      signal: AbortSignal.timeout(400),
    }).then(() => "answers", () => "times out");
    return res === forgotOutcome;
  }));
finish(
  "202 and Location with passthrough; a missing passthrough never answers",
  "ex-accepted: @HttpCode, @Res({ passthrough: true }), then predict the hang",
);
