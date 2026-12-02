// file: examples/1.2/this-rules.mts
console.log("module this:", this); // top level of a module (strict, Section 1.1.4)

const mug = {
  name: "Mug",
  describe() {
    // method shorthand: a function stored in the property describe
    return `I am ${this.name}`;
  },
};
const tea = { name: "Tea" };

console.log(mug.describe()); // implicit: mug is left of the dot
const describe = mug.describe; // the same function, detached from mug
try {
  console.log(describe()); // default: a plain call, so this is undefined
} catch (error) {
  console.log(String(error));
}
console.log(describe.call(tea)); // explicit: call sets this to tea

function total(this: { taxBps: number }, a: number, b: number): number {
  return (a + b) * this.taxBps;
}
console.log(total.call({ taxBps: 2 }, 1, 2)); // call(thisArg, ...arguments)
console.log(total.apply({ taxBps: 3 }, [1, 2])); // apply(thisArg, argumentsArray)
