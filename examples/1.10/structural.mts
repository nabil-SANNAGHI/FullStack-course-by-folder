// file: examples/1.10/structural.mts
// A same-shaped interface and type alias, and an extra property passed on.
interface Money {
  amount: number;
  currency: string;
}
type Price = { amount: number; currency: string };

const money: Money = { amount: 1250, currency: "EUR" };
const price: Price = money; // same shape, different names: accepted
const gift = { amount: 99, currency: "USD", note: "gift" };
const asMoney: Money = gift; // an extra property, passed through a variable: accepted
console.log(price, Object.keys(asMoney));
