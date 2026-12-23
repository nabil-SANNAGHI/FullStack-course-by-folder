// file: examples/4.10/lab-a-heap-keys.mts
// Which numbers a sample can be read from (Section 4.10.11): the keys of
// v8.getHeapStatistics() and of process.memoryUsage(), and whether the two numbers a
// sample keeps for Buffers and for the heap move when a 50 MiB Buffer is kept.
// Prints names and booleans only. Usage (repository root):
// node examples/4.10/lab-a-heap-keys.mts
import { getHeapStatistics } from "node:v8";

const MiB = 1_048_576;
const heap = Object.keys(getHeapStatistics());
const has = (name: string): boolean => heap.includes(name);
console.log(`getHeapStatistics: ${heap.length} keys, arrayBuffers among them: ` +
  `${has("arrayBuffers")}, external_memory: ${has("external_memory")}`);
console.log(`memoryUsage: ${Object.keys(process.memoryUsage()).join(", ")}`);

const before = getHeapStatistics();
const kept = Buffer.alloc(50 * MiB, 1); // written, so its pages are really used
const after = getHeapStatistics();
console.log(`a ${kept.length / MiB} MiB Buffer kept:`);
console.log(`  external_memory up by over 40 MiB: ` +
  `${after.external_memory - before.external_memory > 40 * MiB}`);
console.log(`  used_heap_size up by over 1 MiB: ` +
  `${after.used_heap_size - before.used_heap_size > MiB}`);
