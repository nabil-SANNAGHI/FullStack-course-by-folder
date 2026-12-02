// file: examples/1.6/async-iteration-what-ifs.mts
async function* counter(): AsyncGenerator<number, void, undefined> {
  for (let n = 1; n <= 3; n += 1) {
    await null; // some asynchronous work before each value
    console.log(`produce ${n}`);
    yield n;
  }
}

async function main(): Promise<void> {
  // What if you call next() yourself? It returns a promise of { value, done }.
  const manual = counter();
  const first = manual.next();
  console.log(first); // not settled yet: the body is still waiting
  console.log(await first);

  // What if four next() calls start at once? They queue and settle in order.
  const queued = counter();
  const results = await Promise.all([
    queued.next(),
    queued.next(),
    queued.next(),
    queued.next(),
  ]);
  console.log(results.map((r) => (r.done ? "done" : r.value)).join(" "));

  // What if the source is a plain array of promises? for await awaits each item.
  for await (const item of [Promise.resolve("a"), "b"]) console.log(item);

  // What if you pull again after break? break called return(): closed for good.
  const closed = counter();
  for await (const n of closed) {
    console.log("got", n);
    break;
  }
  console.log(await closed.next());
}

main();
