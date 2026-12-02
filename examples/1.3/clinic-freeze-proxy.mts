// file: examples/1.3/clinic-freeze-proxy.mts
// A deep read-only handler, as in the lab, put in front of a frozen order.
const deepReadOnly: ProxyHandler<object> = {
  get(target, key, receiver) {
    const value: unknown = Reflect.get(target, key, receiver);
    if (typeof value === "object" && value !== null) {
      return new Proxy(value, deepReadOnly); // a new object, not the stored one
    }
    return value;
  },
};

const frozen = Object.freeze({ id: "A-1001", lines: [{ sku: "MUG", quantity: 3 }] });
const view = new Proxy<{ id: string; lines: { sku: string }[] }>(frozen, deepReadOnly);
console.log(view.id); // a string: returned as it is
try {
  console.log(view.lines);
} catch (error) {
  console.log(String(error));
}
console.log(Object.getOwnPropertyDescriptor(frozen, "lines"));

// fix: proxy an unfrozen snapshot, as the lab's runPlugin does
const snapshot = { id: frozen.id, lines: frozen.lines.map((line) => ({ ...line })) };
const safe = new Proxy<{ id: string; lines: { sku: string }[] }>(snapshot, deepReadOnly);
console.log(JSON.stringify(safe.lines)); // reads every nested value through the view
