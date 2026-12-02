// file: examples/1.3/line-accessors.mts
interface Line {
  readonly sku: string;
  quantity: number; // an accessor pair below; to callers it looks like a number
  readonly totalMinor: number; // getter only
}

function createLine(sku: string, unitPriceMinor: number, initial: number): Line {
  let quantity = 1; // closure state (Section 1.1.5) behind the accessors
  const line: Line = {
    sku,
    get quantity() {
      return quantity;
    },
    set quantity(value: number) {
      // a setter: runs on every assignment and receives the assigned value
      if (!Number.isInteger(value) || value < 1) {
        // throw stops the function; error classes and codes are Chapter 1.7
        throw new RangeError(`quantity must be a positive integer, got ${value}`);
      }
      quantity = value;
    },
    get totalMinor() {
      return quantity * unitPriceMinor;
    },
  };
  line.quantity = initial; // the setter validates the first value too
  return line;
}

const mug = createLine("MUG", 1500, 2);
console.log(mug);
mug.quantity = 4;
console.log("quantity", mug.quantity, "total", mug.totalMinor);
for (const bad of [0, 1.5]) {
  try {
    mug.quantity = bad;
  } catch (error) {
    console.log(String(error));
  }
}
console.log("still", mug.quantity); // the rejected writes changed nothing
