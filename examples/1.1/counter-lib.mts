// file: examples/1.1/counter-lib.mts
// The makeCounter factory of counter.mts, exported and without console output,
// so a test can import it.
export interface Counter {
  readonly increment: () => number;
  readonly current: () => number;
}

export function makeCounter(): Counter {
  let count = 0; // a new binding on every call of makeCounter
  return {
    increment: () => {
      count += 1;
      return count;
    },
    current: () => count,
  };
}
