// file: examples/1.6/cheat-sheet.mts
// Chapter 1.6 on one page. Run: node examples/1.6/cheat-sheet.mts
// Helpers are copied from earlier files, not imported.

// A promise that fulfills after ms milliseconds (a timer task, Section 1.6.2).
function delay(ms: number): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

// 1. The loop runs the synchronous code to the end, then every microtask
//    (then and await continuations, queueMicrotask), then the next task (a timer).
async function loopOrder(): Promise<void> {
  const log: string[] = [];
  setTimeout(() => log.push("task"), 0);
  Promise.resolve().then(() => log.push("microtask"));
  log.push("sync");
  await delay(20);
  console.log("order:", log.join(" -> "));
}

// 2. Never block the loop: a long synchronous stretch delays every timer and
//    every other request. Split heavy work into chunks with timers between them,
//    or use worker threads (Chapter 4.2).
async function blocking(): Promise<void> {
  const log: string[] = [];
  setTimeout(() => log.push("zero-delay timer"), 0);
  let checksum = 0;
  for (let step = 0; step < 50_000_000; step += 1) {
    checksum = (checksum + step) % 1_000_003; // busy work: nothing else can run
  }
  log.push(`busy loop done ${checksum > 0}`);
  await delay(20);
  console.log("blocked:", log.join(" -> "));
}

// 3. A promise settles once; later resolve calls are ignored. then always returns
//    a new promise that settles with what its callback returns.
async function settleOnce(): Promise<void> {
  const once = new Promise<number>((resolve) => {
    resolve(1);
    resolve(2); // ignored
  });
  const next = once.then((n) => n * 10);
  console.log("settles once:", await once, "new promise:", next !== once, await next);
}

// 4. Return or await every promise, or its result and its errors are lost.
//    Reject with Error objects: they carry a message and a stack.
async function returnEveryPromise(): Promise<void> {
  async function save(id: string): Promise<string> {
    await delay(1);
    return id;
  }
  const lost = await Promise.resolve("A-1").then((id) => {
    save(id); // no return: the next step gets undefined and does not wait
  });
  const kept = await Promise.resolve("A-2").then((id) => save(id));
  const reason = await Promise.reject(new Error("feed down")).catch(String);
  console.log("no return:", lost, "returned:", kept, "reason:", reason);
}

// 5. An async function always returns a promise; a throw inside it becomes a
//    rejection, so the caller sees it with await or catch, not at the call.
async function asyncThrows(): Promise<void> {
  async function checkQty(qty: number): Promise<number> {
    if (qty < 1) throw new Error(`bad qty ${qty}`);
    return qty;
  }
  const pending = checkQty(0); // no throw here
  console.log("async returns a promise:", pending instanceof Promise);
  console.log("rejection:", await pending.catch(String));
}

// 6. forEach does not await an async callback; use for...of with await.
async function forEachDoesNotAwait(): Promise<void> {
  const done: string[] = [];
  ["A-1", "A-2"].forEach(async (id) => {
    await delay(1);
    done.push(id);
  });
  console.log("after forEach:", done.length);
  for (const id of ["B-1", "B-2"]) {
    await delay(30); // 30 ms: the forEach timers (1 ms) fire first
    done.push(id);
  }
  console.log("after for...of:", done);
}

// 7. Awaiting in a loop serializes the waits; start every call first, then await
//    them together, so the total is the slowest call, not the sum.
async function startThenAwait(): Promise<void> {
  let running = 0;
  let peak = 0;
  async function lookup(sku: string): Promise<string> {
    running += 1;
    peak = Math.max(peak, running);
    await delay(5);
    running -= 1;
    return sku;
  }
  for (const sku of ["MUG", "PEN", "CAP"]) await lookup(sku);
  const sequentialPeak = peak;
  peak = 0;
  await Promise.all(["MUG", "PEN", "CAP"].map(lookup)); // all three start now
  console.log("in flight, sequential:", sequentialPeak, "parallel:", peak);
}

// 8. all fails fast, allSettled reports every outcome, any needs one success,
//    race settles with the first result but does not stop the loser (Chapter 1.7).
async function combinators(): Promise<void> {
  const fail = (message: string): Promise<never> => Promise.reject(new Error(message));
  const all = await Promise.all([Promise.resolve(1), fail("x")]).catch(String);
  const settled = await Promise.allSettled([Promise.resolve(1), fail("x")]);
  console.log("all:", all, "allSettled:", settled.map((result) => result.status));
  const any = await Promise.any([fail("a"), Promise.resolve("b")]);
  let loserFinished = false;
  const slow = delay(30).then(() => {
    loserFinished = true;
    return "slow";
  });
  const winner = await Promise.race([delay(5).then(() => "fast"), slow]);
  console.log("any:", any, "race:", winner, "loser finished yet:", loserFinished);
  await slow;
  console.log("loser finished later:", loserFinished);
}

// 9. An async generator fetches the next page only when for await pulls it;
//    break closes the generator, so no further page is requested.
async function pullPages(): Promise<void> {
  let requests = 0;
  async function* rows(): AsyncGenerator<string, void, undefined> {
    for (let page = 1; page <= 3; page += 1) {
      requests += 1;
      await delay(1); // the page request
      yield* [`P${page}-a`, `P${page}-b`];
    }
  }
  for await (const row of rows()) {
    if (row === "P1-b") break;
  }
  console.log("pages requested for two rows:", requests);
}

// 10. No await between a read and the write that depends on it: another call
//     runs in the gap and both write from the same stale value.
async function readThenWrite(): Promise<void> {
  let stock = 5;
  async function reserveBroken(): Promise<void> {
    const read = stock;
    await delay(1); // the other reserve reads the same 5 here
    stock = read - 1;
  }
  async function reserve(): Promise<void> {
    stock -= 1; // read and write in one synchronous stretch
    await delay(1);
  }
  await Promise.all([reserveBroken(), reserveBroken()]);
  const broken = stock;
  stock = 5;
  await Promise.all([reserve(), reserve()]);
  console.log("two reserves from 5, broken:", broken, "fixed:", stock);
}

// 11. Bound concurrency and keep results by index, so input order survives.
//     Copied from acme-orders/src/lib/concurrency.mts (Section 1.6.8), with
//     strings for the item and result types.
async function mapWithLimit(
  source: AsyncIterable<string> | Iterable<string>,
  limit: number,
  worker: (item: string) => Promise<string>,
): Promise<string[]> {
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw new RangeError(`limit must be an integer of at least 1, got ${limit}`);
  }
  const results: string[] = [];
  const inFlight = new Set<Promise<void>>();
  let failed = false;
  let firstError: unknown;
  let index = 0;
  for await (const item of source) {
    if (failed) break;
    const position = index;
    index += 1;
    // the callbacks run later, after task is assigned (TDZ, Section 1.1.3)
    const task: Promise<void> = Promise.try(worker, item).then(
      (result) => {
        results[position] = result; // by index, not by finishing order
        inFlight.delete(task);
      },
      (reason: unknown) => {
        if (!failed) firstError = reason;
        failed = true;
        inFlight.delete(task);
      },
    );
    inFlight.add(task);
    if (inFlight.size >= limit) await Promise.race(inFlight); // a free slot
  }
  await Promise.all(inFlight);
  if (failed) throw firstError;
  return results;
}

async function boundedImport(): Promise<void> {
  const latency = new Map([["A-1", 80], ["A-2", 20], ["A-3", 40], ["A-4", 60]]);
  const finished: string[] = [];
  let running = 0;
  let peak = 0;
  const results = await mapWithLimit(latency.keys(), 2, async (id) => {
    running += 1;
    peak = Math.max(peak, running);
    await delay(latency.get(id) ?? 0);
    running -= 1;
    finished.push(id);
    return `saved ${id}`;
  });
  console.log("finished:", finished.join(" "), "peak:", peak);
  console.log("results:", results);
}

async function main(): Promise<void> {
  await loopOrder();
  await blocking();
  await settleOnce();
  await returnEveryPromise();
  await asyncThrows();
  await forEachDoesNotAwait();
  await startThenAwait();
  await combinators();
  await pullPages();
  await readThenWrite();
  await boundedImport();
}

main(); // a rejection here exits with code 1 (Section 1.6.4)
