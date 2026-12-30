// file: examples/5.5/exercises/survivor-probe.mjs
// Section 5.5.14: tests the one claim of exercise-mutant-reasons.tsv that is stronger
// than "no check sends this input": the regular expression mutant of ref-pipe.mts
// (/^PO-\d{1,6}$/ against /^PO-[0-9a-z]{1,6}$/) behaves like the solution on a stated set.
// The pipe upper-cases first, so the probe applies trim().toUpperCase() and then both
// expressions to "PO-" plus every UTF-16 code unit, "PO-1" plus every code unit, "PO-"
// plus every code unit plus "1", and "PO-" plus every string of three ASCII characters.
const solution = /^PO-\d{1,6}$/;
const mutant = /^PO-[0-9a-z]{1,6}$/;
const prep = (text) => text.trim().toUpperCase();
let inputs = 0;
let differ = 0;
const first = [];
const same = (text) => {
  inputs += 1;
  const ref = prep(text);
  if (solution.test(ref) !== mutant.test(ref)) {
    differ += 1;
    if (first.length < 3) first.push(JSON.stringify(text));
  }
};
for (let unit = 0; unit < 0x10000; unit += 1) {
  const c = String.fromCharCode(unit);
  same(`PO-${c}`);
  same(`PO-1${c}`);
  same(`PO-${c}1`);
}
for (let a = 0; a < 128; a += 1) {
  for (let b = 0; b < 128; b += 1) {
    for (let c = 0; c < 128; c += 1) {
      same(`PO-${String.fromCharCode(a, b, c)}`);
    }
  }
}
console.log("$ node examples/5.5/exercises/survivor-probe.mjs");
console.log(`inputs tried: ${inputs}`);
console.log(`inputs where the two expressions differ: ${differ}`);
if (first.length > 0) console.log(`first: ${first.join(" ")}`);
