// file: examples/4.1/heap-limit.mts
import { getHeapStatistics } from "node:v8";

const mib = getHeapStatistics().heap_size_limit / 1024 / 1024;
console.log(`heap limit ${Math.round(mib)} MiB`);
