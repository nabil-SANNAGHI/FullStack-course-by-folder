// file: examples/1.2/broken/arrow-new.mts
// ({ sku }): parentheses make the braces an object literal, not a block body
const Line = (sku: string) => ({ sku });

try {
  console.log(new Line("MUG")); // bug: new on an arrow function
} catch (error) {
  console.log(String(error));
}
