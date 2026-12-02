// Starter for the exercise "Guided: remove functions" (Section 1.1.10). Copy this file
// to examples/1.1/solutions/ex-loop-handlers.mts and fix the loop there.
const lines = ["MUG", "TEA", "PEN"];

// Bug: every function reports the same index.
const removers: (() => string)[] = [];
let i: number;
for (i = 0; i < lines.length; i++) {
  removers.push(() => `remove line ${i}`);
}
console.log(removers.map((remove) => remove()));
