// file: examples/1.3/shared-methods.mts
interface Order {
  id: string;
  lineTotalsMinor: number[]; // integer cents (Section 1.2.2; Chapter 1.4)
  totalMinor(this: Order): number;
  describe(this: Order): string;
}

const orderMethods = {
  totalMinor(this: Order): number {
    let sum = 0;
    for (const lineTotal of this.lineTotalsMinor) sum += lineTotal;
    return sum;
  },
  describe(this: Order): string {
    return `${this.id}: ${this.totalMinor()}`;
  },
};

function createOrder(id: string, lineTotalsMinor: number[]): Order {
  const order: Order = Object.create(orderMethods); // any (Chapter 1.10)
  order.id = id; // data: own properties, one set per order
  order.lineTotalsMinor = lineTotalsMinor;
  return order;
}

const a = createOrder("A-1001", [3000, 500]);
const b = createOrder("A-1002", [1500]);
const c = createOrder("A-1003", []);
console.log(a.describe(), b.describe(), c.describe());
console.log("shared:", a.describe === b.describe, Object.hasOwn(a, "describe"));

// A write creates an own property on c that shadows the inherited method.
c.describe = function (this: Order): string {
  return `${this.id}: empty`;
};
console.log(a.describe(), c.describe(), Object.hasOwn(c, "describe"));
