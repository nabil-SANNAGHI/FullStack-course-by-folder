// file: examples/1.2/reduce-empty.mts
const amounts: number[] = []; // an empty cart
try {
  console.log(amounts.reduce((sum, n) => sum + n)); // no initial value
} catch (error) {
  console.log(String(error));
}
console.log("with 0:", amounts.reduce((sum, n) => sum + n, 0));
