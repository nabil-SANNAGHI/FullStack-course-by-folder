// file: acme-orders/server/test/shutdown.test.mts
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { createLogger } from "../src/log/logger.mts";
import { createShutdown } from "../src/shutdown/shutdown.mts";
import type { ShutdownOptions, Step } from "../src/shutdown/shutdown.mts";

// The coordinator with an injected clock, timer and exit: nothing here waits for real
// time. `fire()` is the deadline passing; `exits` is what process.exit would have got.
const limit = { timeout: 30_000 };

interface FakeTimer {
  readonly ms: number;
  unref: number;
  cleared: number;
  fire(): void;
}

function rig(steps: readonly Step[], extra: Partial<ShutdownOptions> = {}) {
  const lines: Record<string, unknown>[] = [];
  const exits: number[] = [];
  const timers: FakeTimer[] = [];
  let tick = 0;
  const shutdown = createShutdown({
    steps,
    timeoutMs: 5_000,
    log: createLogger({ sink: (line) => void lines.push(JSON.parse(line)) }),
    exit: (code) => void exits.push(code),
    now: () => (tick += 5), // every reading is 5 ms after the last
    setTimer: (fn, ms) => {
      const timer: FakeTimer = {
        ms,
        unref: 0,
        cleared: 0,
        fire: () => {
          if (timer.cleared === 0) fn(); // like a real timer, a cleared one never fires
        },
      };
      timers.push(timer);
      return { unref: () => ++timer.unref, clear: () => ++timer.cleared };
    },
    ...extra,
  });
  const msgs = (): string[] => lines.map((l) => `${l["msg"]} ${l["step"] ?? ""}`.trim());
  return { shutdown, lines, exits, timers, msgs };
}

test("steps run in order, one at a time, under one deadline timer", limit, async () => {
  const events: string[] = [];
  const named = (name: string): Step => ({
    name,
    run: async () => {
      events.push(`start ${name}`);
      await Promise.resolve(); // a real await, no real waiting
      events.push(`end ${name}`);
    },
  });
  const { shutdown, lines, exits, timers, msgs } = rig(["a", "b", "c"].map(named));
  assert.equal(await shutdown.run("SIGTERM"), 0);
  assert.deepEqual(events, ["start a", "end a", "start b", "end b", "start c", "end c"]);
  assert.deepEqual(msgs(), [
    "shutdown started",
    "shutdown step a",
    "shutdown step b",
    "shutdown step c",
  ]);
  assert.deepEqual(lines[0]?.["steps"], ["a", "b", "c"]);
  assert.equal(lines[0]?.["reason"], "SIGTERM");
  assert.equal(lines[1]?.["ms"], 5); // the injected clock, not a measurement
  assert.deepEqual(exits, [0]);
  // one timer for all three steps: unref'd, and cleared when the work ended
  assert.equal(timers.length, 1);
  assert.deepEqual(
    [timers[0]?.ms, timers[0]?.unref, timers[0]?.cleared],
    [5_000, 1, 1],
  );
});

test("a failing step does not stop the next one; the code is 1", limit, async () => {
  const ran: string[] = [];
  const steps: Step[] = [
    { name: "a", run: () => void ran.push("a") },
    { name: "b", run: async () => { throw new Error("boom"); } },
    { name: "c", run: () => { throw new Error("sync boom"); } },
    { name: "d", run: async () => void ran.push("d") },
  ];
  const { shutdown, lines, exits, msgs } = rig(steps);
  assert.equal(await shutdown.run("SIGTERM"), 1);
  assert.deepEqual(ran, ["a", "d"]);
  assert.deepEqual(msgs(), [
    "shutdown started",
    "shutdown step a",
    "shutdown step failed b",
    "shutdown step failed c",
    "shutdown step d",
  ]);
  assert.equal(lines[2]?.["level"], "error");
  assert.deepEqual(exits, [1]);
});

test("the deadline names the running step and aborts its signal", limit, async () => {
  let seen: AbortSignal | undefined;
  const inside = Promise.withResolvers<void>();
  const never: Step = {
    name: "drain",
    run: (signal) => {
      seen = signal;
      inside.resolve();
      return new Promise<void>(() => {}); // ignores the signal: the race still ends
    },
  };
  const after: Step = { name: "after", run: () => assert.fail("must not run") };
  const { shutdown, lines, exits, timers } = rig([never, after]);
  const done = shutdown.run("SIGTERM");
  await inside.promise;
  assert.equal(seen?.aborted, false);
  timers[0]?.fire(); // the deadline passes
  assert.equal(await done, 1);
  assert.equal(seen?.aborted, true);
  const forced = lines.find((l) => l["msg"] === "shutdown forced");
  assert.equal(forced?.["step"], "drain");
  assert.equal(forced?.["level"], "error");
  assert.ok(Array.isArray(forced?.["active"])); // process.getActiveResourcesInfo()
  assert.deepEqual(exits, [1]);
  assert.equal(timers[0]?.cleared, 1);
});

test("run is idempotent: a second call gets the first promise", limit, async () => {
  let runs = 0;
  const { shutdown, exits, lines } = rig([{ name: "a", run: () => void (runs += 1) }]);
  const first = shutdown.run("SIGTERM");
  const second = shutdown.run("SIGINT");
  assert.equal(first, second);
  assert.equal(await second, 0);
  assert.equal(runs, 1);
  assert.deepEqual(exits, [0]);
  const started = lines.filter((l) => l["msg"] === "shutdown started");
  assert.deepEqual(started.map((l) => l["reason"]), ["SIGTERM"]);
});

test("flush finishes before exit is called", limit, async () => {
  const written: string[] = [];
  const logged: string[] = [];
  let atExit: [number, number] | undefined;
  const shutdown = createShutdown({
    steps: [{ name: "a", run: () => {} }],
    timeoutMs: 5_000,
    log: createLogger({
      // a sink that settles late, so a missing flush is visible (Section 4.8.9)
      sink: async (line) => {
        logged.push(line);
        await sleep(20);
        written.push(line);
      },
    }),
    exit: () => void (atExit = [written.length, logged.length]),
  });
  await shutdown.run("SIGTERM");
  assert.ok(atExit !== undefined && atExit[1] >= 2);
  assert.deepEqual(atExit, [logged.length, logged.length]); // every line had settled
});

test("a second signal exits at once; the remover works", limit, async (t) => {
  const gate = Promise.withResolvers<void>();
  const started = Promise.withResolvers<void>();
  t.after(() => gate.resolve()); // the stuck step ends with the test
  const stuck: Step = {
    name: "stuck",
    run: async () => {
      started.resolve();
      await gate.promise;
    },
  };
  const { shutdown, exits, lines } = rig([stuck]);
  const target = new EventEmitter();
  const remove = shutdown.installSignals(target);
  assert.equal(target.listenerCount("SIGTERM"), 1);
  assert.equal(target.listenerCount("SIGINT"), 1);
  target.emit("SIGINT"); // the first signal, of either kind, starts the shutdown
  await started.promise;
  assert.deepEqual(exits, []);
  target.emit("SIGTERM"); // the second one does not wait for anything
  assert.deepEqual(exits, [1]);
  assert.equal(lines.filter((l) => l["msg"] === "shutdown started").length, 1);
  assert.equal(lines.at(-1)?.["signal"], "SIGTERM");
  remove();
  assert.equal(target.listenerCount("SIGTERM"), 0);
  assert.equal(target.listenerCount("SIGINT"), 0);
});
