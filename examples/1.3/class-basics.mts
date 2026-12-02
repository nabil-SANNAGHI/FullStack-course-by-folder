// file: examples/1.3/class-basics.mts
class Line {
  static created = 0; // static: lives on the class itself, shared by all lines

  readonly sku: string; // fields: own data every instance gets
  quantity: number;
  unitPriceMinor = 0; // integer cents (Section 1.2.2; Chapter 1.4); set before the body

  constructor(sku: string, quantity: number, unitPriceMinor: number) {
    if (quantity < 1) {
      // throw stops the function; error classes are Chapter 1.7
      throw new RangeError(`quantity must be at least 1, got ${quantity}`);
    }
    this.sku = sku; // this is the new object
    this.quantity = quantity;
    this.unitPriceMinor = unitPriceMinor;
    Line.created += 1;
  }

  get totalMinor(): number {
    return this.quantity * this.unitPriceMinor; // a getter, as in Section 1.3.2
  }

  describe(): string {
    return `${this.quantity} x ${this.sku} = ${this.totalMinor}`;
  }
}

const mug = new Line("MUG", 2, 1500);
console.log(mug); // Node prints the class name before the braces
console.log(mug.describe());
console.log(typeof Line, Object.getPrototypeOf(mug) === Line.prototype);
console.log(Object.getOwnPropertyNames(Line.prototype)); // own keys, enumerable or not
console.log(Object.keys(mug), mug instanceof Line, Line.created);
