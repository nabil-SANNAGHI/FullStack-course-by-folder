// file: examples/1.9/exercises/ex-read-only-cache/read-only-view.mts
// Starter for the exercise "Challenge: a weak proxy cache" (Section 1.9.9): a copy
// of Section 1.3.8's deep read-only handler. Copy this folder to
// examples/1.9/solutions/ex-read-only-cache/ and fix it there.
// Bug: no cache, so each read of a nested object makes a new proxy.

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
