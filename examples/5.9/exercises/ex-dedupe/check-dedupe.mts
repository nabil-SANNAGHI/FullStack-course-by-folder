// file: examples/5.9/exercises/ex-dedupe/check-dedupe.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-dedupe. A gate holds one
// handler; no timer, no broker, no port.
import { caught, finish, flush, gate, load, test } from "../harness.mts";

type Exercise = typeof import("./consumer.mts");
const { createConsumer } = await load<Exercise>(import.meta.dirname, "consumer.mts");

const counting = () => {
  const ran: string[] = [];
  const handle = async (e: { eventId: string }): Promise<void> => {
    ran.push(e.eventId);
  };
  return { ran, handle };
};
const ev = (eventId: string) => ({ eventId });

await test("a new event is handled once; a repeat is a duplicate", async () => {
  const c = counting();
  const consumer = createConsumer(c.handle, { maxSeen: 10 });
  const out = [await consumer.consume(ev("a")), await consumer.consume(ev("a")),
    await consumer.consume(ev("b"))];
  return out.join() === "handled,duplicate,handled" && c.ran.join() === "a,b";
});

await test("a copy that arrives while the first runs is a duplicate", async () => {
  const hold = gate();
  const entered = gate();
  const ran: string[] = [];
  const consumer = createConsumer(async (e: { eventId: string }) => {
    ran.push(e.eventId);
    if (ran.length > 1) return; // a second run (a broken consumer) is not held
    entered.open();
    await hold.opened;
  }, { maxSeen: 10 });
  const first = consumer.consume(ev("a"));
  await entered.opened;
  const second = await consumer.consume(ev("a"));
  hold.open();
  return second === "duplicate" && (await first) === "handled" && ran.length === 1;
});

await test("a handler that throws frees the id: the redelivery runs", async () => {
  let calls = 0;
  const boom = new Error("charge failed");
  const consumer = createConsumer(async () => {
    calls += 1;
    if (calls === 1) throw boom;
  }, { maxSeen: 10 });
  const got = await caught(consumer.consume(ev("a")));
  const again = await consumer.consume(ev("a"));
  const third = await consumer.consume(ev("a"));
  return got === boom && again === "handled" && third === "duplicate" && calls === 2;
});

await test("it remembers exactly maxSeen ids, the oldest forgotten first", async () => {
  const c = counting();
  const consumer = createConsumer(c.handle, { maxSeen: 2 });
  await consumer.consume(ev("a"));
  await consumer.consume(ev("b"));
  const kept = [await consumer.consume(ev("a")), await consumer.consume(ev("b"))];
  await consumer.consume(ev("c")); // forgets "a", the oldest
  const after = [await consumer.consume(ev("c")), await consumer.consume(ev("b"))];
  const forgotten = await consumer.consume(ev("a"));
  return kept.join() === "duplicate,duplicate" && after.join() === "duplicate,duplicate"
    && forgotten === "handled" && c.ran.join() === "a,b,c,a";
});

await test("maxSeen 1 is allowed: only the last id is remembered", async () => {
  const c = counting();
  const consumer = createConsumer(c.handle, { maxSeen: 1 });
  const out = [await consumer.consume(ev("a")), await consumer.consume(ev("a")),
    await consumer.consume(ev("b")), await consumer.consume(ev("a"))];
  return out.join() === "handled,duplicate,handled,handled";
});

await test("an event with no usable eventId is refused and not handled", async () => {
  const c = counting();
  const consumer = createConsumer(c.handle, { maxSeen: 10 });
  const bad: unknown[] = [];
  for (const event of [{}, { eventId: "" }, { eventId: 7 }, { eventId: null }]) {
    bad.push(await caught(consumer.consume(event as { eventId: string })));
  }
  return bad.every((e) => e instanceof RangeError) && c.ran.length === 0;
});

await test("a bad maxSeen is a RangeError when the consumer is made", async () => {
  const c = counting();
  const results: unknown[] = [];
  for (const maxSeen of [0, -1, 2.5, Number.NaN]) {
    try { createConsumer(c.handle, { maxSeen }); results.push("made"); } catch (e) {
      results.push(e);
    }
  }
  await flush();
  return results.every((e) => e instanceof RangeError);
});

finish("each eventId is handled once, a failed one may come again, memory is bounded",
  "ex-dedupe: an idempotent consumer with a bounded seen set");
