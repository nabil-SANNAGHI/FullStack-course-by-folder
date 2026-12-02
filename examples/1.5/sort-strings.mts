// file: examples/1.5/sort-strings.mts
const totalsMinor = [100000, 25000, 7500]; // $1,000.00, $250.00, $75.00 in cents

function smallestFirstBroken(totals: readonly number[]): number[] {
  return totals.toSorted(); // bug: no comparator
}

function smallestFirst(totals: readonly number[]): number[] {
  return totals.toSorted((a, b) => a - b);
}

console.log(smallestFirstBroken(totalsMinor));
console.log(totalsMinor.map((total) => String(total))); // diagnosis: the text forms
console.log(smallestFirst(totalsMinor), totalsMinor);
