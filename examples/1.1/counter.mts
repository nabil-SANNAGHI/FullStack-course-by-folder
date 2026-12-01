// file: examples/1.1/counter.mts
interface Counter {
  readonly increment: () => number;
  readonly current: () => number;
}

function makeCounter(): Counter {
  let count = 0; // a new binding on every call of makeCounter
  return {
    increment: () => {
      count += 1;
      return count;
    },
    current: () => count, // same call, so the same count as increment
  };
}

const first = makeCounter();
const second = makeCounter();
first.increment();
first.increment();
second.increment();
console.log("first:", first.current(), "second:", second.current());
console.log("count visible from outside:", "count" in first);
