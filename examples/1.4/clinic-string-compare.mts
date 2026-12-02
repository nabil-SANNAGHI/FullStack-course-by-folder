// file: examples/1.4/clinic-string-compare.mts
// a CSV line (comma-separated values); split cuts it at each comma into strings
const [sku = "", qty = "", stock = ""] = "MUG,10,9".split(",");

// broken: > on two strings compares code units, "1" (49) before "9" (57)
console.log(`${sku}: ordered ${qty}, stock ${stock}, too many?`, qty > stock);

// fix: convert with the rules of Section 1.4.3 before comparing
function parseQuantity(text: string): number {
  const value = Number(text.trim()); // explicit conversion
  if (text.trim() === "" || !Number.isInteger(value) || value < 0) {
    throw new RangeError(`not a whole quantity: "${text}"`);
  }
  return value;
}
console.log("too many?", parseQuantity(qty) > parseQuantity(stock));
