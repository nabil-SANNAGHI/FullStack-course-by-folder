// file: examples/1.5/generator-what-ifs.mts
function* two(): Generator<number, string, undefined> {
  yield 1;
  return "done"; // ends the generator with done: true
}
console.log([...two()]); // consumers ignore the return value

function* inner(): Generator<number, string, undefined> {
  yield 2;
  return "r";
}
function* outer(): Generator<number, void, undefined> {
  yield 1;
  const result = yield* inner(); // yield* evaluates to inner's return value
  console.log("inner returned", result);
  yield 3;
}
console.log([...outer()]);

function* fibonacci(): Generator<number, void, undefined> {
  let [a, b] = [0, 1];
  while (true) {
    yield a; // infinite, but each value is computed only when asked
    [a, b] = [b, a + b]; // swap: both get values from a new array at once
  }
}
const first: number[] = [];
for (const n of fibonacci()) {
  if (first.length === 10) break; // the consumer decides when to stop
  first.push(n);
}
console.log(first.join(" "));

function* runningTotal(): Generator<number, void, number> {
  let total = 1;
  while (true) total += yield total; // yield receives the value passed to next
}
const t = runningTotal();
console.log(t.next().value, t.next(9).value, t.next(4).value);
