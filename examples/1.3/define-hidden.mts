// file: examples/1.3/define-hidden.mts
interface Order {
  id: string;
  internalNote?: string; // ? marks an optional property
}

const order: Order = { id: "A-1" };
// Attributes left out of the descriptor default to false.
Object.defineProperty(order, "internalNote", { value: "vip" });
console.log(Object.getOwnPropertyDescriptor(order, "internalNote"));
console.log(order.internalNote, Object.keys(order), JSON.stringify(order));
try {
  order.internalNote = "gold"; // writable is false
} catch (error) {
  console.log(String(error));
}

const shown: Order = { id: "A-2" };
Object.defineProperty(shown, "internalNote", { value: "vip", enumerable: true });
console.log(Object.keys(shown), JSON.stringify(shown));
