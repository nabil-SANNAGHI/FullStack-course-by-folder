// file: examples/4.4/abort-generators.mts
import { Readable, Writable } from "node:stream";
import { pipeline } from "node:stream/promises";

const mode = process.argv[2] ?? "abort";

// An endless source: it never ends by itself.
async function* orders(): AsyncGenerator<number> {
  for (let id = 1; ; id++) yield id;
}

// Stage: drop even numbers, multiply the rest by ten.
async function* tenTimes(source: AsyncIterable<number>): AsyncGenerator<number> {
  for await (const n of source) {
    if (n % 2 === 1) yield n * 10;
  }
}

function report(error: unknown): string {
  const e = error as NodeJS.ErrnoException;
  return `${e.name} ${e.code}`;
}

if (mode === "abort" || mode === "pre") {
  const ac = new AbortController();
  if (mode === "pre") ac.abort();
  let seen = 0;
  const sink = new Writable({
    objectMode: true,
    write(_chunk, _encoding, callback) {
      if (++seen === 5) ac.abort(); // abort from the data path, not a timer
      callback();
    },
  });
  try {
    await pipeline(Readable.from(orders()), sink, { signal: ac.signal });
    console.log("resolved");
  } catch (error) {
    console.log("rejected:", report(error), "| chunks seen:", seen > 0);
  }
} else if (mode === "stage") {
  const out: number[] = [];
  await pipeline(
    Readable.from([1, 2, 3]),
    tenTimes,
    async function (source: AsyncIterable<number>) {
      for await (const n of source) out.push(n);
    },
  );
  console.log(out);
} else if (mode === "last") {
  const sum = await pipeline(
    Readable.from([1, 2]),
    async function* (source: AsyncIterable<number>) {
      for await (const n of source) yield n * 2;
    },
    async function (source: AsyncIterable<number>) {
      let total = 0;
      for await (const n of source) total += n;
      return total;
    },
  );
  console.log("resolved with", sum);
} else {
  // Experimental: Readable#map with concurrency; item 1 is the slow one.
  const finish: number[] = [];
  const mapped = Readable.from([1, 2, 3, 4, 5, 6]).map(
    async (n: number) => {
      await new Promise((resolve) => setTimeout(resolve, n === 1 ? 50 : 5));
      finish.push(n);
      return n;
    },
    { concurrency: 3 },
  );
  const result: number[] = [];
  for await (const n of mapped) result.push(n);
  console.log("completed:", finish.join(","), "| output:", result.join(","));
}
