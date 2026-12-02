// file: examples/1.4/bigint.mts
const big = 9007199254740993n; // the n suffix makes a BigInt literal
console.log(typeof big, big + 1n, 2n ** 64n);
// % is the remainder; its sign follows the left side
console.log(7n / 2n, -7n / 2n, -7n % 2n); // division truncates toward zero
console.log(1n < 2, Number(2n ** 64n)); // comparing works; converting back rounds

const loose = (a: unknown, b: unknown): boolean => a == b; // as in Section 1.4.3
const strict = (a: unknown, b: unknown): boolean => a === b;
console.log(loose(1n, 1), strict(1n, 1));

const count = JSON.parse("2"); // JSON.parse's result is unchecked (Chapter 1.10)
const attempts = [
  () => big * count, // tsc rejects bigint * number; here it cannot see the number
  () => BigInt(1.5),
  () => BigInt("1.5"),
  () => JSON.stringify({ n: 1n }),
];
for (const attempt of attempts) {
  try {
    console.log(attempt());
  } catch (error) {
    console.log(String(error));
  }
}
