// file: acme-orders/src/lib/read-only-view.mts
// A deep read-only Proxy handler. Reads pass through, and nested objects come back
// behind the same handler; every write throws TypeError, the error the engine throws
// for frozen objects (Section 1.3.6). No cache: each read of a nested object makes a
// new proxy (a cache keyed by object needs WeakMap, Section 1.9.4).

// Higher-order (Section 1.2.2): builds a trap that refuses one kind of write.
function refuse(action: string): (target: object, key: string | symbol) => boolean {
  return (_target, key) => {
    throw new TypeError(`read-only view: cannot ${action} ${String(key)}`);
  };
}

export const readOnlyHandler: ProxyHandler<object> = {
  get(target, key, receiver) {
    const value: unknown = Reflect.get(target, key, receiver);
    // typeof null is also "object" (Chapter 1.4)
    if (typeof value === "object" && value !== null) {
      return new Proxy(value, readOnlyHandler); // deep: nested objects are views too
    }
    return value;
  },
  set: refuse("set"),
  deleteProperty: refuse("delete"),
  defineProperty: refuse("define"),
  setPrototypeOf(): boolean {
    throw new TypeError("read-only view: cannot set the prototype");
  },
  // Object.freeze and Object.preventExtensions run this before defining properties
  preventExtensions(): boolean {
    throw new TypeError("read-only view: cannot prevent extensions");
  },
};
