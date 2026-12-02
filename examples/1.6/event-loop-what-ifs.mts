// file: examples/1.6/event-loop-what-ifs.mts
let runs = 0;
function again(): void {
  runs += 1;
  if (runs < 1000) queueMicrotask(again); // each run queues the next one
}

setTimeout(() => console.log("timer queued first"), 0);
Promise.resolve().then(() => console.log("then queued second")); // after, in source
queueMicrotask(again);
setTimeout(() => console.log(`second timer after microtasks: ${runs}`), 0);
console.log("script done");
