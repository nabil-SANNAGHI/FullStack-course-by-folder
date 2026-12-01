// file: examples/1.1/clinic-outer-let.mts
// One report function per tenant. `i` is declared before the loop to use it later.
const tenants = ["acme", "globex", "initech"];

const broken: (() => string)[] = [];
let i: number;
for (i = 0; i < tenants.length; i++) {
  broken.push(() => `${i}: ${tenants[i]}`); // all three share the one outer `i`
}
console.log("loop stopped at", i);
console.log("broken:", broken.map((report) => report()));

const fixed: (() => string)[] = [];
for (let j = 0; j < tenants.length; j++) {
  fixed.push(() => `${j}: ${tenants[j]}`); // `let` in the head: one `j` per iteration
}
console.log("fixed:", fixed.map((report) => report()));
