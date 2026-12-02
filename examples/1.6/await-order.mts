// file: examples/1.6/await-order.mts
// async marks a function that always returns a promise; await may appear inside it.
async function work(): Promise<string> {
  console.log("A: before await (sync part)"); // runs inside the call, like any function
  await null; // pauses work here; the caller continues; the rest runs as a microtask
  console.log("A: after await");
  return "done"; // fulfills the promise that work() returned
}

console.log("start");
setTimeout(() => console.log("timeout"), 0); // a task (Section 1.6.2)
const result = work();
console.log("work returned", result); // a pending promise, not "done"
result.then(() => console.log("then")); // a reaction on the async function's promise
console.log("end");
