// file: examples/1.3/solutions/ex-revocable-view.mts
// Starts from examples/1.3/exercises/ex-revocable-view.mts. The demo moved to
// ex-revocable-view-demo.mts, so the tests that import this file print nothing extra.
export interface ViewLine {
  readonly sku: string;
  readonly quantity: number;
}

export interface OrderView {
  readonly id: string;
  readonly lines: readonly ViewLine[];
}

export interface Session {
  readonly handler: ProxyHandler<object>;
  revokeAll(): void;
}

// One session per plugin call: it remembers how to revoke every nested view it made.
export function createSession(): Session {
  const revokers: (() => void)[] = [];
  const handler: ProxyHandler<object> = {
    get(target, key, receiver) {
      const value: unknown = Reflect.get(target, key, receiver);
      if (typeof value === "object" && value !== null) {
        // Proxy.revocable returns { proxy, revoke } (Section 1.3.7).
        const nested = Proxy.revocable(value, handler);
        revokers.push(nested.revoke);
        return nested.proxy;
      }
      return value;
    },
    set(_target, key): boolean {
      throw new TypeError(`read-only view: cannot set ${String(key)}`);
    },
  };
  function revokeAll(): void {
    for (const revoke of revokers) revoke();
    revokers.length = 0; // forget them: each proxy is switched off for good
  }
  return { handler, revokeAll };
}

export function runPlugin(order: OrderView, plugin: (view: OrderView) => void): void {
  const { handler, revokeAll } = createSession();
  const root = Proxy.revocable<OrderView>(order, handler); // generics: Section 1.11.3
  try {
    plugin(root.proxy);
  } finally {
    // finally runs whether the plugin returned or threw (errors: Chapter 1.7).
    root.revoke();
    revokeAll();
  }
}
