// file: examples/1.9/weak-set.mts
interface OrderRow {
  readonly id: string;
}

// A WeakSet remembers which orders were already sent, without keeping them alive.
const notified = new WeakSet<OrderRow>();

function notifyOnce(order: OrderRow): boolean {
  if (notified.has(order)) return false; // already sent: skip
  notified.add(order);
  return true; // sent now
}

const order: OrderRow = { id: "A-1" };
console.log("first call sends:", notifyOnce(order));
console.log("second call sends:", notifyOnce(order));
console.log("an equal copy sends:", notifyOnce({ ...order })); // identity, not content
