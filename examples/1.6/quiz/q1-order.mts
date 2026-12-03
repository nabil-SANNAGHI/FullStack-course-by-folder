// file: examples/1.6/quiz/q1-order.mts
async function load(): Promise<void> {
  console.log("load: start");
  await Promise.resolve(); // an already fulfilled promise
  console.log("load: after await");
}

setTimeout(() => console.log("timer"), 0);
Promise.resolve().then(() => console.log("then"));
load(); // never rejects; nothing waits for it
console.log("end of script");
