// file: examples/1.3/prototype-chain.mts
interface Product {
  name: string;
  describe(this: Product): string;
}

const productMethods = {
  describe(this: Product): string {
    return `I am ${this.name}`;
  },
};

// Object.create returns a new object whose prototype is productMethods.
// Its type is any: TypeScript does not check this value (Chapter 1.10).
const mug: Product = Object.create(productMethods);
mug.name = "Mug"; // an own property

console.log(
  mug.describe(), // not own: found on the prototype
  Object.getPrototypeOf(mug) === productMethods, // reads the prototype
  Object.hasOwn(mug, "describe"), // own properties only
  "describe" in mug, // in also follows the chain
);
console.log(Object.getPrototypeOf(productMethods) === Object.prototype);
console.log(Object.getPrototypeOf(Object.prototype)); // the end of every chain

for (const key in mug) console.log("for...in:", key); // inherited keys too
console.log(Object.keys(mug)); // own keys only

// Record<string, string>: an object with any string keys and string values
// (generics: Section 1.11.2)
const dictionary: Record<string, string> = Object.create(null); // no prototype
console.log("toString" in mug, "toString" in dictionary);
console.log(mug instanceof Object, dictionary instanceof Object);
