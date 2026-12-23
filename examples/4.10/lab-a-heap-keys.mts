// file: examples/4.10/lab-a-heap-keys.mts
// Which numbers a sample can be read from (Section 4.10.11): the keys of
// v8.getHeapStatistics() and of process.memoryUsage(). Prints names only.
// Usage (repository root): node examples/4.10/lab-a-heap-keys.mts
import { getHeapStatistics } from "node:v8";

const heap = Object.keys(getHeapStatistics());
const has = (name: string): boolean => heap.includes(name);
console.log(`getHeapStatistics: ${heap.length} keys, arrayBuffers among them: ` +
  `${has("arrayBuffers")}, external_memory: ${has("external_memory")}`);
console.log(`memoryUsage: ${Object.keys(process.memoryUsage()).join(", ")}`);
