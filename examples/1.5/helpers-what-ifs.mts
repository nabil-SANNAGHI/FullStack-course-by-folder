// file: examples/1.5/helpers-what-ifs.mts
const doubled = [1, 2, 3].values().map((n) => n * 2);
console.log(doubled.toArray(), doubled.toArray()); // one-shot: the second pass is empty

let next = 0;
const evens: Iterator<number> = {
  // a plain object with next(): an iterator, but without the helpers
  next() {
    const value = next;
    next += 2;
    return { value, done: value > 4 };
  },
};
console.log(Iterator.from(evens).toArray()); // wrapped, so it gains the helpers

try {
  [1, 2, 3].values().drop(-1); // the count is checked at once
} catch (error) {
  console.log(String(error));
}
try {
  [1, 2, 3].values().take(NaN); // so is NaN
} catch (error) {
  console.log(String(error));
}

function* fibonacci(): Generator<number, void, undefined> {
  let [a, b] = [0, 1];
  while (true) {
    yield a;
    [a, b] = [b, a + b];
  }
}
console.log(fibonacci().drop(5).take(3).toArray()); // safe: take ends the infinite source
