// file: examples/1.5/array-what-ifs.mts
const three = [1, 2, 3];
console.log(three.with(-1, 9)); // a negative index counts from the end
try {
  three.with(5, 1); // past the end
} catch (error) {
  console.log(String(error));
}
const grown = [1, 2, 3];
grown[5] = 1; // index assignment grows the array; slots 3 and 4 are never set
console.log(grown, grown.length);

const empty: number[] = [];
console.log(empty.reduce((sum, x) => sum + x, 0), empty.every((x) => x > 0));
console.log(empty.some((x) => x > 0));
try {
  empty.reduce((sum, x) => sum + x); // no initial value
} catch (error) {
  console.log(String(error));
}
