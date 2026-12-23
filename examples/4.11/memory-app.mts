// file: examples/4.11/memory-app.mts
// Runs inside a container. Mode "limits" prints what Node.js reports about memory,
// "heap" grows the V8 heap until something kills it, "cluster" forks two workers that
// print their own heap limit.
import cluster from "node:cluster";
import { totalmem } from "node:os";
import { getHeapStatistics } from "node:v8";

const MiB = 1024 * 1024;
const mode = process.argv[2] ?? "limits";
const heapLimit = (): number => getHeapStatistics().heap_size_limit / MiB;

if (mode === "limits") {
  console.log(`constrained ${process.constrainedMemory()} B, available `
    + `${Math.round(process.availableMemory() / MiB)} MiB`);
  console.log(`heap_size_limit ${Math.round(heapLimit())} MiB, `
    + `os.totalmem ${Math.round(totalmem() / MiB)} MiB`);
} else if (mode === "heap") {
  console.log("growing the heap");
  const kept: number[][] = [];
  for (;;) kept.push(new Array<number>(100_000).fill(1));
} else if (cluster.isPrimary) {
  console.log(`primary execArgv ${process.execArgv.join(" ")}`);
  for (let i = 0; i < 2; i++) cluster.fork();
  let left = 2;
  cluster.on("exit", () => {
    left -= 1;
    if (left === 0) process.exit(0);
  });
} else {
  console.log(`worker ${cluster.worker?.id} execArgv ${process.execArgv.join(" ")}`
    + ` heap_size_limit ${Math.round(heapLimit())} MiB`);
  process.exit(0);
}
