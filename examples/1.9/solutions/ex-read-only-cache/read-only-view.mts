// file: examples/1.9/solutions/ex-read-only-cache/read-only-view.mts
// Solution to "Challenge: a weak proxy cache" (Section 1.9.9), from the starter
// examples/1.9/exercises/ex-read-only-cache/: Section 1.3.8's deep read-only
// handler, now with one proxy per nested object.

// Higher-order (Section 1.2.2): builds a trap that refuses one kind of write.
function refuse(action: string): (target: object, key: string | symbol) => boolean {
  return (_target, key) => {
    throw new TypeError(`read-only view: cannot ${action} ${String(key)}`);
  };
}

// Nested object -> its proxy. Weak keys: an entry dies with its object. A WeakMap
// value may refer to its own key (the proxy refers to its target) without keeping
// the key alive.
const views = new WeakMap<object, object>();

export const readOnlyHandler: ProxyHandler<object> = {
  get(target, key, receiver) {
    const value: unknown = Reflect.get(target, key, receiver);
    // typeof null is also "object" (Chapter 1.4)
    if (typeof value === "object" && value !== null) {
      const cached = views.get(value);
      if (cached !== undefined) return cached; // the same proxy on every read
      const view = new Proxy(value, readOnlyHandler); // deep: nested views too
      views.set(value, view);
      return view;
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
