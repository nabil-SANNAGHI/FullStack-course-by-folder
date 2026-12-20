// file: examples/4.2/regex.mts (one nested-quantifier match; run once per process)
const count = Number(process.argv[2] ?? "26");
const start = performance.now();
const matched = /^(a+)+$/.test(`${"a".repeat(count)}b`);
console.log(`regex, ${count} a's then b: ${Math.round(performance.now() - start)} ms`,
  `(matched: ${matched})`);
