// file: examples/1.5/broken/sort-boolean.mts
const totals = [30, 10, 20];
console.log(totals.toSorted((a, b) => a > b)); // a boolean, not a number
