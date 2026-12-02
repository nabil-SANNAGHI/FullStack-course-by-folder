// file: examples/1.3/copy-compare.mts
class Line {
  sku: string;
  #quantity = 2;

  constructor(sku: string) {
    this.sku = sku;
  }

  describe(): string {
    return `${this.#quantity} x ${this.sku}`;
  }
}

const order = { id: "A-1001", shipping: { feeMinor: 495 } };
const spread = { ...order }; // shallow: a new outer object, the same nested object
const deep = structuredClone(order); // deep: the nested object is copied too
console.log(spread.shipping === order.shipping, deep.shipping === order.shipping);

const line = structuredClone(new Line("MUG")); // TypeScript still calls this a Line
console.log(line, line instanceof Line, { ...new Line("CUP") } instanceof Line);
try {
  console.log(line.describe());
} catch (error) {
  console.log(String(error));
}

try {
  console.log(JSON.stringify({ total: () => 1 })); // JSON skips functions
  structuredClone({ total: () => 1 });
} catch (error) {
  console.log(String(error));
}

// Map: a key-value collection (Chapter 1.5)
const value = { note: undefined, fee: 495, tags: new Map([["vip", true]]) };
console.log(structuredClone(value));
console.log(JSON.parse(JSON.stringify(value))); // JSON.parse turns JSON text into values

const loop: { self?: object } = {};
loop.self = loop; // a cycle: the object refers to itself
const copy = structuredClone(loop);
console.log(copy.self === copy);
try {
  JSON.stringify(loop);
} catch (error) {
  console.log(String(error).split("\n")[0]); // first line of a longer message
}
