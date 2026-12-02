// file: examples/1.5/sorting.mts
const shelf = [3, 1, 2];
const alias = shelf; // a second reference to the same array (Section 1.1.2)
shelf.sort(); // mutating: sorts in place
console.log(alias);

console.log([10, 9, 1].sort()); // no comparator: items compared as strings
console.log([10, 9, 1].toSorted((a, b) => a - b)); // negative result puts a first
const words = ["apple", "Zebra", "banana"];
console.log(words.toSorted(), words.toSorted((a, b) => a.localeCompare(b, "en")));

const original = [3, 1, 2];
console.log(original.toSorted(), original.toReversed());
// with(index, value) replaces one item; toSpliced(start, count, ...items) removes
// count items at start and inserts items there
console.log(original.with(0, 9), original.toSpliced(1, 1, 7, 8));
console.log(original); // unchanged

const jobs = [
  { id: "b", priority: 1 },
  { id: "a", priority: 1 },
  { id: "c", priority: 0 },
];
// b and a tie on priority: a stable sort keeps b before a
console.log(jobs.toSorted((x, y) => x.priority - y.priority).map((job) => job.id));
