// file: examples/4.1/timing.mts
import { performance } from "node:perf_hooks";

const t = performance.nodeTiming;
const fmt = (n: number): string => n.toFixed(1);
console.log(`nodeStart ${fmt(t.nodeStart)}`);
console.log(`v8Start ${fmt(t.v8Start)}`);
console.log(`environment ${fmt(t.environment)}`);
console.log(`bootstrapComplete ${fmt(t.bootstrapComplete)}`);
console.log(`loopStart ${t.loopStart}`);
setTimeout(() => {
  console.log(`loopStart in a timer: ${performance.nodeTiming.loopStart > 0}`);
}, 1);
