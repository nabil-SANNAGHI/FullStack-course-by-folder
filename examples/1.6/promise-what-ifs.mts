// file: examples/1.6/promise-what-ifs.mts
function wait(ms: number): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

// Each what-if returns a promise, so the next one starts after it (no interleaving).
function thenOnFulfilled(): Promise<void> {
  const done = Promise.resolve("late then: callback ran").then(console.log);
  console.log("late then: next line"); // runs first: the callback is a microtask
  return done;
}

function returnThenable(): Promise<void> {
  // A thenable: any object with a then method. The chain calls it and adopts the value.
  const thenable = {
    then(onFulfilled: (value: number) => void): void {
      console.log("thenable: then called");
      onFulfilled(42);
    },
  };
  // ": unknown": TypeScript cannot type this thenable's value (generics: Section 1.11.2)
  return Promise.resolve()
    .then((): unknown => thenable)
    .then((value) => console.log("thenable: adopted", value));
}

function rethrowInCatch(): Promise<void> {
  return Promise.reject(new Error("save failed")) // already rejected
    .catch((reason: unknown) => {
      console.log("rethrow: logged", String(reason));
      throw reason; // rethrow: the chain stays rejected
    })
    .then(() => console.log("rethrow: never printed"))
    .catch((reason: unknown) => console.log("rethrow: still rejected", String(reason)));
}

function forgetReturn(): Promise<void> {
  return Promise.resolve()
    .then(() => {
      wait(20).then(() => console.log("no return: inner save done")); // no return
    })
    .then((value) => console.log("no return: next step got", value));
}

thenOnFulfilled().then(returnThenable).then(rethrowInCatch).then(forgetReturn);
