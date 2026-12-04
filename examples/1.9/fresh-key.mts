// file: examples/1.9/fresh-key.mts
interface OrderSnapshot {
  readonly id: string;
  readonly totalMinor: number;
}

class Order {
  readonly id: string;
  readonly totalMinor: number;
  constructor(id: string, totalMinor: number) {
    this.id = id;
    this.totalMinor = totalMinor;
  }
  snapshot(): OrderSnapshot {
    return { id: this.id, totalMinor: this.totalMinor }; // a new object every call
  }
}

const labels = new WeakMap<object, string>();
let computed = 0;
function label(key: object, order: Order): string {
  const cached = labels.get(key);
  if (cached !== undefined) return cached;
  computed += 1;
  const text = `${order.id}: ${order.totalMinor} cents`;
  labels.set(key, text);
  return text;
}

const order = new Order("A-1", 1_250);
for (let read = 0; read < 3; read += 1) label(order.snapshot(), order); // the bug
console.log("keyed by snapshot(), computed:", computed);

computed = 0;
for (let read = 0; read < 3; read += 1) label(order, order); // the fix
console.log("keyed by the order, computed:", computed);
