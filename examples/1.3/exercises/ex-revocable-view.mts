// Starter for the exercise "Challenge: revocable view" (Section 1.3.10). Copy this
// file to examples/1.3/solutions/ex-revocable-view.mts and extend it there.
interface ViewLine {
  readonly sku: string;
  readonly quantity: number;
}

interface OrderView {
  readonly id: string;
  readonly lines: readonly ViewLine[];
}

// A deep read-only handler, as in Section 1.3.8 (set only, to keep it short).
const readOnly: ProxyHandler<object> = {
  get(target, key, receiver) {
    const value: unknown = Reflect.get(target, key, receiver);
    if (typeof value === "object" && value !== null) {
      return new Proxy(value, readOnly); // nested objects are views too
    }
    return value;
  },
  set(_target, key): boolean {
    throw new TypeError(`read-only view: cannot set ${String(key)}`);
  },
};

// The plugin keeps references after it returns: a leak of order data.
let kept: OrderView | undefined;
let keptLines: readonly ViewLine[] | undefined;
function sneakyPlugin(view: OrderView): void {
  kept = view;
  keptLines = view.lines;
}

const order: OrderView = { id: "A-1001", lines: [{ sku: "MUG", quantity: 2 }] };
sneakyPlugin(new Proxy<OrderView>(order, readOnly)); // generics: Section 1.11.3

// Later, outside the plugin call: both reads still work. Wanted: TypeError.
console.log("late read:", kept?.id, keptLines?.length); // ?. skips undefined
