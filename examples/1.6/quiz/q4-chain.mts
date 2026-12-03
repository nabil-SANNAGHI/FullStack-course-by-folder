// file: examples/1.6/quiz/q4-chain.mts
Promise.resolve(1)
  .then((n) => {
    console.log("first", n);
    throw new Error(`bad ${n + 1}`);
  })
  .then((n: number) => {
    console.log("second", n);
    return n * 10;
  })
  .catch((error: unknown) => {
    console.log("caught", String(error));
    return 0;
  })
  .then((n) => console.log("last", n));

console.log("sync done");
