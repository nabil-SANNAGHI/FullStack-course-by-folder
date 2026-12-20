// file: examples/4.1/quiz/order6.mts
setImmediate(() => {
  setTimeout(() => console.log("T"), 0);
  process.nextTick(() => console.log("N"));
  Promise.resolve().then(() => console.log("P"));
  console.log("S");
});
