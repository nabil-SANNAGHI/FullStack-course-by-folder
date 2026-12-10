// file: examples/1.6/promise-basics.mts
// new Promise<number>(executor): the type argument <number> reads "a promise of a
// number" (built-in generic types: Section 1.11.2).
const ready = new Promise<number>((resolve, reject) => {
  console.log("executor runs now"); // the executor runs inside the constructor
  resolve(1); // fulfills the promise with the value 1
  resolve(2); // ignored: a settled promise never changes
  reject(new Error("too late")); // ignored too
});
console.log("after constructor");
console.log(ready); // Node.js prints the state and the value

const waiting = new Promise<number>(() => {}); // nobody settles it: pending forever
console.log(waiting);

// then queues its callback (a reaction) and returns a NEW promise at once
const next = ready.then((value) => value + 1);
console.log(ready === next, next);
next.then((value) => console.log("next fulfilled with", value));

const failed = new Promise<number>(() => {
  throw new Error("inside executor"); // a throw in the executor rejects the promise
});
// catch(onRejected) registers a reaction for the rejected case only
failed.catch((reason: unknown) => console.log("executor throw became:", String(reason)));
