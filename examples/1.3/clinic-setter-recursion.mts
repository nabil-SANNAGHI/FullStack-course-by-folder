// file: examples/1.3/clinic-setter-recursion.mts
class BrokenLine {
  sku: string;

  constructor(sku: string, quantity: number) {
    this.sku = sku;
    this.quantity = quantity; // runs the setter below
  }

  get quantity(): number {
    return this.quantity; // reads the accessor again
  }

  set quantity(value: number) {
    this.quantity = value; // bug: assigns to the accessor, which runs this setter
  }
}

try {
  new BrokenLine("MUG", 2);
} catch (error) {
  console.log(String(error));
}

// fix: the accessor guards a differently named private field
class Line {
  sku: string;
  #quantity = 0;

  constructor(sku: string, quantity: number) {
    this.sku = sku;
    this.quantity = quantity;
  }

  get quantity(): number {
    return this.#quantity;
  }

  set quantity(value: number) {
    if (!Number.isInteger(value) || value <= 0) {
      throw new RangeError(`quantity must be a positive integer, got ${value}`);
    }
    this.#quantity = value;
  }
}

console.log(new Line("MUG", 2).quantity);
