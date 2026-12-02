// file: examples/1.6/solutions/ex-send-all.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { sendAllParallel, sendAllSequential } from "./ex-send-all.mts";
import type { Confirmation, Send } from "./ex-send-all.mts";

interface Recorder {
  readonly log: string[];
  readonly peak: () => number; // most sends running at the same time
  readonly send: Send;
}

// A fake sender: each send ends in a later task (a zero-delay timer), after every
// microtask, so the log order follows from the queues alone (Section 1.6.2).
function recorder(): Recorder {
  const log: string[] = [];
  let running = 0;
  let peak = 0;
  async function send(confirmation: Confirmation): Promise<void> {
    running += 1;
    peak = Math.max(peak, running);
    log.push(`start ${confirmation.orderId}`);
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    log.push(`end ${confirmation.orderId}`);
    running -= 1;
  }
  return { log, peak: () => peak, send };
}

const confirmations: Confirmation[] = [
  { orderId: "A-1", email: "ann@example.com" },
  { orderId: "A-2", email: "ben@example.com" },
  { orderId: "A-3", email: "cy@example.com" },
];

test("sequential: every send has ended, one at a time, when it settles", async () => {
  const fake = recorder();
  assert.equal(await sendAllSequential(confirmations, fake.send), 3);
  assert.deepEqual(fake.log, [
    "start A-1", "end A-1", "start A-2", "end A-2", "start A-3", "end A-3",
  ]);
  assert.equal(fake.peak(), 1);
});

test("parallel: every send has ended when it settles; all three overlap", async () => {
  const fake = recorder();
  assert.equal(await sendAllParallel(confirmations, fake.send), 3);
  assert.equal(fake.log.filter((line) => line.startsWith("end")).length, 3);
  assert.equal(fake.peak(), 3);
});
