// file: examples/4.3/memory.mts
const MiB = 1024 * 1024;
const mb = (n: number): string => (n / MiB).toFixed(1);
const usage = (label: string): void => {
  const m = process.memoryUsage();
  console.log(label.padEnd(22), "rss", mb(m.rss), "| heapUsed", mb(m.heapUsed),
    "| external", mb(m.external), "| arrayBuffers", mb(m.arrayBuffers));
};

usage("start");
const big = Buffer.alloc(200 * MiB);
usage("after alloc(200 MiB)");
console.log("big.length:", big.length, "(never written or read)");

const cost = (label: string, make: (n: number) => Buffer, size: number): void => {
  const loops = 200;
  const start = performance.now();
  for (let i = 0; i < loops; i++) make(size).fill(1);
  const ms = performance.now() - start;
  console.log(`${label} ${size} B, ${loops} loops, each filled: ${ms.toFixed(1)} ms`);
};
for (const size of [64, MiB]) {
  cost("alloc      ", Buffer.alloc, size);
  cost("allocUnsafe", Buffer.allocUnsafe, size);
}
