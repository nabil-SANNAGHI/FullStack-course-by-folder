// file: examples/1.1/solutions/ex-loop-handlers.mts
const lines = ["MUG", "TEA", "PEN"];

// Broken: `i` is declared before the loop, so all three functions share one binding,
// which holds 3 once the loop has finished (Section 1.1.9).
const broken: (() => string)[] = [];
let i: number;
for (i = 0; i < lines.length; i++) {
  broken.push(() => `remove line ${i}`);
}
console.log(broken.map((remove) => remove()));

// Fixed: `let` in the `for` head creates a new `index` binding for each iteration.
const fixed: (() => string)[] = [];
for (let index = 0; index < lines.length; index++) {
  fixed.push(() => `remove line ${index} (${lines[index]})`);
}
console.log(fixed.map((remove) => remove()));
