// file: examples/1.10/broken/excess-property.mts
interface Money {
  amount: number;
  currency: string;
}
// a fresh object literal written where Money is expected: extra keys are checked
const gift: Money = { amount: 99, currency: "USD", note: "gift" };
console.log(gift);
