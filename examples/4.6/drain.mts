// file: examples/4.6/drain.mts
// Awaiting 'drain' (Section 4.4.4) with events.once. Pick: node drain.mts <mode>
import { once } from "node:events";
import { Writable } from "node:stream";

const mode = process.argv[2] ?? "slow";
const slow = new Writable({
  highWaterMark: 16,
  write(_chunk, _encoding, done) {
    setImmediate(done); // a sink that takes a moment per chunk
  },
});
const bad = new Writable({
  write(_chunk, _encoding, done) {
    done(new Error("disk full"));
  },
});

if (mode === "slow") {
  let falses = 0;
  for (let i = 0; i < 10; i++) {
    if (!slow.write("0123456789")) {
      falses++;
      await once(slow, "drain"); // wait until the buffer has emptied
    }
  }
  console.log("write returned false", falses, "times");
  console.log("drain listeners left", slow.listenerCount("drain"));
} else {
  const waiting = once(bad, "drain"); // attached before the failing write
  bad.write("x");
  try {
    await waiting;
  } catch (err) {
    console.log("once rejected with:", (err as Error).message);
  }
}
