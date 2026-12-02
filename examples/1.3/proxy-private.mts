// file: examples/1.3/proxy-private.mts
class Line {
  sku: string;
  #quantity: number;

  constructor(sku: string, quantity: number) {
    this.sku = sku;
    this.#quantity = quantity;
  }

  get quantity(): number {
    return this.#quantity; // `this` is whatever object the read went through
  }
}

const line = new Line("MUG", 2);
const view = new Proxy(line, {});
console.log(view.sku);
try {
  console.log(view.quantity);
} catch (error) {
  console.log(String(error));
}

// the fix: proxy a snapshot (a plain copy of the data), not the instance
// TypeError matches the engine's error for frozen objects (Section 1.3.6)
const readOnly: ProxyHandler<object> = {
  set(_target, key): boolean {
    throw new TypeError(`read-only view: cannot set ${String(key)}`);
  },
};
const snapshot = { sku: line.sku, quantity: line.quantity };
const safe = new Proxy<{ sku: string; quantity: number }>(snapshot, readOnly);
console.log(safe.quantity);
try {
  safe.quantity = 0;
} catch (error) {
  console.log(String(error));
}
