// file: examples/1.4/float-compare.mts
const price = 1.1; // dollars as a double: the mistake
const total = price * 3;
const paid = 3.3;
console.log(total, total === paid, total.toFixed(20));

const priceCents = 110; // integer cents (minor units, Section 1.4.5)
const totalCents = priceCents * 3;
console.log(totalCents, totalCents === 330);

// for measurements, not money: equal within a tolerance you choose
function closeEnough(a: number, b: number, tolerance: number): boolean {
  return Math.abs(a - b) <= tolerance;
}
console.log(closeEnough(total, paid, 1e-9));
