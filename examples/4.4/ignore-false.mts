// file: examples/4.4/ignore-false.mts
import { once } from "node:events";
import { Writable } from "node:stream";

const MIB = 1024 * 1024;
const mib = (n: number): string => (n / MIB).toFixed(1);

async function run(honour: boolean): Promise<void> {
  let reached = 0;
  const sink = new Writable({
    highWaterMark: 65536,
    write(_chunk, _encoding, callback) {
      reached++;
      setImmediate(callback);
    },
  });
  const base = process.memoryUsage().arrayBuffers;
  let peakQueued = 0;
  let peakBuffers = 0;
  let falses = 0;
  for (let i = 0; i < 5000; i++) {
    const ok = sink.write(Buffer.alloc(65536));
    peakQueued = Math.max(peakQueued, sink.writableLength);
    peakBuffers = Math.max(peakBuffers, process.memoryUsage().arrayBuffers);
    if (!ok) {
      falses++;
      if (honour) await once(sink, "drain");
    }
  }
  console.log(`${honour ? "honouring false" : "ignoring false"}:`);
  console.log(`  chunks that reached the sink after the loop: ${reached}`);
  console.log(`  write() returned false ${falses} times`);
  console.log(`  peak writableLength ${peakQueued / 1024} KiB`);
  console.log(`  arrayBuffers start ${mib(base)} MiB, peak ${mib(peakBuffers)} MiB`);
  sink.end();
  await once(sink, "finish");
  console.log("  finish, writableFinished", sink.writableFinished);
}

console.log('NODE_OPTIONS "' + (process.env.NODE_OPTIONS ?? "") + '"');
await run(process.argv[2] === "honour");
