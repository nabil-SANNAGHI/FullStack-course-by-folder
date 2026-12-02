// file: examples/1.3/clinic-clone-class.mts
interface LineData {
  readonly sku: string;
  readonly quantity: number;
}

class Line {
  readonly sku: string;
  readonly quantity: number;

  constructor(sku: string, quantity: number) {
    this.sku = sku;
    this.quantity = quantity;
  }

  describe(): string {
    return `${this.quantity} x ${this.sku}`;
  }

  // a static factory: rebuilds a real instance from plain data
  static fromData(data: LineData): Line {
    return new Line(data.sku, data.quantity);
  }
}

// a saved cart comes back from storage as JSON text
const saved = JSON.stringify([new Line("MUG", 2)]);
const restored: Line[] = JSON.parse(saved); // JSON.parse returns any: no tsc error
try {
  console.log(restored.map((line) => line.describe()));
} catch (error) {
  console.log(String(error));
}

const parsed: LineData[] = JSON.parse(saved); // honest type: plain data
const lines = parsed.map((data) => Line.fromData(data));
console.log(lines.map((line) => line.describe()), lines[0] instanceof Line);
