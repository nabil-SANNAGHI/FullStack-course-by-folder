// file: examples/1.5/quiz/q1-arrays.mts
const totals = [5, 40, 300];
const sorted = totals.sort(); // no comparator
const copy = sorted.toSorted((a, b) => a - b);
const changed = copy.with(1, 0);
console.log(sorted === totals, copy, changed);
console.log(totals); // the original, printed last
