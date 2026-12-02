// file: examples/1.3/solutions/ex-record-changes.mts
export interface CartDraft {
  sku: string;
  quantity: number;
}

export interface Recorder {
  readonly proxy: CartDraft;
  readonly changes: string[];
}

// A tiny version of Immer's draft (Section 2.9.6): writes are logged, then forwarded.
export function recordChanges(draft: CartDraft): Recorder {
  const changes: string[] = [];
  const proxy = new Proxy<CartDraft>(draft, {
    set(target, key, value, receiver) {
      changes.push(`set ${String(key)} = ${String(value)}`);
      return Reflect.set(target, key, value, receiver); // the default write
    },
  });
  return { proxy, changes };
}
