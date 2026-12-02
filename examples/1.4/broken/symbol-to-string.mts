// file: examples/1.4/broken/symbol-to-string.mts
const a = Symbol("a");
console.log(a === Symbol("a"), Symbol.for("a") === Symbol.for("a"));
console.log(String(a), a.description); // explicit conversion and the label work
try {
  console.log(`${a}`); // implicit conversion to a string
} catch (error) {
  console.log(String(error));
}
try {
  console.log(a + "");
} catch (error) {
  console.log(String(error));
}
