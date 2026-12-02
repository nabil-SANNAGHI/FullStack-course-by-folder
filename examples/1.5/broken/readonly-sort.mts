// file: examples/1.5/broken/readonly-sort.mts
const received: readonly number[] = [30, 10, 20];
received.sort(); // sort would reorder the caller's array
console.log(received.toSorted((a, b) => a - b)); // allowed: returns a copy
