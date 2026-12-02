// file: examples/1.4/doubles.mts
// toFixed(20) prints the stored double rounded to 20 decimals, as a string
console.log(0.1 + 0.2, 0.1 + 0.2 === 0.3, (0.1).toFixed(20));
console.log(Number.EPSILON); // the gap between 1 and the next larger double
// 1e308 is 1 times 10 to the 308th
console.log(1e308 * 10, -1e308 * 10, 0 / 0); // overflow, and an undefined result

// ** is the exponent operator: 2 ** 53 is 2 to the power 53
console.log(Number.MAX_SAFE_INTEGER, 2 ** 53, 2 ** 53 + 1, 2 ** 53 === 2 ** 53 + 1);
console.log(
  Number.isSafeInteger(2 ** 53 - 1),
  Number.isSafeInteger(2 ** 53),
  Number.isInteger(5.0), // Section 1.1.7: a whole number, of any size
  Number.isSafeInteger(1e20),
);
