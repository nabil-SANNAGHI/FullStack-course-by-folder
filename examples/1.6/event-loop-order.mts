// file: examples/1.6/event-loop-order.mts
console.log("1 sync start");
setTimeout(() => console.log("6 timeout"), 0); // a task: waits in the task queue
// Promise.resolve() is a promise that already has its value (Section 1.6.3);
// then(fn) queues fn as a microtask once the value is there.
Promise.resolve()
  .then(() => console.log("3 then 1")) // queued now
  .then(() => console.log("5 then 2")); // queued only when "then 1" has run
queueMicrotask(() => console.log("4 queueMicrotask")); // queues a microtask directly
console.log("2 sync end");
