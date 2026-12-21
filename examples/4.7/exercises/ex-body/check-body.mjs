// file: examples/4.7/exercises/ex-body/check-body.mjs
// Usage (repository root): node examples/4.7/exercises/ex-body/check-body.mjs
// Solution: SOLUTION=1, same command (checks examples/4.7/solutions/ex-body).
import { once } from "node:events";
import http from "node:http";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-body` : here;
const url = pathToFileURL(`${dir}/body.mts`).href;
const { readBodyLimited, BodyTooLarge } = await import(url);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};

const CAP = 1024;
let seen = {};
const leftOpen = () => seen.kind === "too-large" && seen.destroyed === false;
const server = http.createServer(async (req, res) => {
  try {
    const body = await readBodyLimited(req, CAP);
    seen = { kind: "ok", size: body.length };
    res.end(`ok ${body.length}`);
  } catch (err) {
    const kind = err instanceof BodyTooLarge ? "too-large" : String(err);
    seen = { kind, destroyed: req.destroyed };
    res.writeHead(413, { Connection: "close" }).end("too large");
  }
});
server.listen(0, "127.0.0.1");
await once(server, "listening", { signal: AbortSignal.timeout(5000) });
const base = `http://127.0.0.1:${server.address().port}`;

async function post(body, counter) {
  const reply = await fetch(base, {
    method: "POST",
    body,
    duplex: "half",
    signal: AbortSignal.timeout(5000),
  });
  const pulled = counter ? counter.pulled : 0;
  return { status: reply.status, text: await reply.text(), pulled };
}

function slowChunks(counter) {
  let n = 0;
  return new ReadableStream({
    async pull(controller) {
      if (n >= 10) return controller.close();
      await sleep(30);
      counter.pulled = ++n;
      controller.enqueue(new Uint8Array(500));
    },
  });
}

// A stand-in request that counts how many chunks the reader asked for.
function counting(declared, sizes) {
  const state = { reads: 0 };
  async function* chunks() {
    for (const size of sizes) {
      state.reads++;
      yield Buffer.alloc(size);
    }
  }
  const req = { headers: { "content-length": String(declared) } };
  req.iterator = () => chunks();
  req[Symbol.asyncIterator] = chunks;
  return { req, state };
}

try {
  const over = counting(4000, [500, 500]);
  const refused = await readBodyLimited(over.req, CAP).then(() => null, (e) => e);
  test("a declared length over the cap is refused before any read",
    refused instanceof BodyTooLarge && over.state.reads === 0);
  const exact = counting(CAP, [512, 512]);
  const whole = await readBodyLimited(exact.req, CAP).then((b) => b, () => null);
  test("a declared length exactly at the cap is accepted", whole?.length === CAP);

  const small = await post("x".repeat(500));
  test("a body under the cap is returned whole", small.text === "ok 500");

  const declared = await post("x".repeat(4000));
  test("a declared length over the cap gives 413", declared.status === 413);
  test("... as BodyTooLarge, request left open", leftOpen());

  const counter = { pulled: 0 };
  const chunked = await post(slowChunks(counter), counter);
  test("a chunked upload over the cap gives 413", chunked.status === 413);
  test("... as BodyTooLarge, request left open", leftOpen());
  test("... and the reply came before the upload ended", chunked.pulled < 10);
} finally {
  server.closeAllConnections();
  server.close();
}
if (ok) console.log("PASS: 413 decided early, the request left open");
else {
  console.log("FAIL: declared length first, count while reading, destroyOnReturn false");
  process.exitCode = 1;
}
