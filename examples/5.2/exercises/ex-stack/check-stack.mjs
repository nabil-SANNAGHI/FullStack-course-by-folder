// file: examples/5.2/exercises/ex-stack/check-stack.mjs
// Usage (repository root): node examples/5.2/exercises/ex-stack/check-stack.mjs
// Solution: SOLUTION=1, same command (checks examples/5.2/solutions/ex-stack).
// Servers on port 0, loopback only, closed before the end.
import { finish, load, test } from "../harness.mjs";
import { buildGiven } from "./given.mts";

const { buildFixed, prediction } = await load(import.meta.dirname, "stack.mts");

async function get(app, path) {
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${path}`,
      { signal: AbortSignal.timeout(5000) });
    return { status: res.status, type: res.headers.get("content-type") ?? "",
      text: await res.text() };
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

const ran = [];
const given = await get(buildGiven(ran), "/boom");
test("the stack as given: 500 as an HTML page, neither handler ran",
  given.status === 500 && given.type.startsWith("text/html") && ran.length === 0);
test("prediction is one of early, three, default",
  ["early", "three", "default"].includes(prediction));
test("prediction: the default handler answered GET /boom", prediction === "default");
const ok = await get(buildFixed(), "/ok");
test("fixed: GET /ok is still 200 {\"ok\":true}",
  ok.status === 200 && ok.text === "{\"ok\":true}");
const boom = await get(buildFixed(), "/boom");
test("fixed: GET /boom is 500 JSON {\"error\":{\"code\":\"INTERNAL\"}}",
  boom.status === 500 && boom.type.startsWith("application/json") &&
  boom.text === "{\"error\":{\"code\":\"INTERNAL\"}}");
test("fixed: the message of the error is not in the answer",
  !boom.text.includes("hunter2"));
finish("GET /boom was answered by the default handler; one four-parameter handler last",
  "ex-stack: predict who answers GET /boom, then make it JSON INTERNAL");
