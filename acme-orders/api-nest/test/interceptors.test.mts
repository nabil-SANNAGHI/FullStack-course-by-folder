// file: acme-orders/api-nest/test/interceptors.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { Controller, Get } from "@nestjs/common";
import { bearer, startPipeline } from "./pipeline-helpers.mts";

const limit = { timeout: 30_000 };

// The slow handler waits for the test to open its gate, so no test depends on a clock:
// the deadline (20 ms) passes, the answer goes out, and the handler is still waiting.
let opened = Promise.withResolvers<void>();
let finished = Promise.withResolvers<string>();

@Controller("work")
class Work {
  @Get("quick")
  quick(): string {
    return "quick";
  }

  @Get("slow")
  async slow(): Promise<string> {
    await opened.promise;
    finished.resolve("finished");
    return "late";
  }
}

const reset = () => {
  opened = Promise.withResolvers<void>();
  finished = Promise.withResolvers<string>();
};

test("the logging row carries the handler's name and a duration", limit, async (t) => {
  const { base, rows } = await startPipeline(t, [Work]);
  const res = await fetch(`${base}/work/quick`, { headers: bearer });
  assert.equal(res.status, 200);
  const handled = rows.filter((row) => row["msg"] === "handled");
  assert.equal(handled.length, 1);
  assert.equal(handled[0]?.["handler"], "Work.quick");
  assert.ok(Number.isInteger(handled[0]?.["ms"])); // whole milliseconds
});

test("a handler past the deadline is answered 503 TIMEOUT", limit, async (t) => {
  reset();
  t.after(() => opened.resolve());
  const { base, rows } = await startPipeline(t, [Work], 20);
  const res = await fetch(`${base}/work/slow`, { headers: bearer });
  assert.equal(res.status, 503);
  assert.equal(await res.text(), '{"error":{"code":"TIMEOUT"}}');
  assert.equal(rows.some((row) => row["msg"] === "handled"), false);
});

test("the limit: the handler still finishes after the 503", limit, async (t) => {
  reset();
  t.after(() => opened.resolve());
  const { base } = await startPipeline(t, [Work], 20);
  const res = await fetch(`${base}/work/slow`, { headers: bearer });
  assert.equal(res.status, 503); // the client has its answer ...
  opened.resolve();
  assert.equal(await finished.promise, "finished"); // ... and the work still ran
});
