// file: examples/5.6/exercises/ex-collide/cache.mts
// Given for ex-collide (Section 5.6.14): a tenant wrapper over one shared key-value map,
// in a correct form and three leaking variants (Section 5.6.10 shows the same idea
// over orders). The tenant comes from the box of Section 5.6.7.
import { AsyncLocalStorage } from "node:async_hooks";

export type Variant = "correct" | "no-prefix" | "no-separator" | "keys-unfiltered"
  | "keys-unstripped";
export interface Cache {
  set(key: string, value: string): void;
  get(key: string): string | undefined;
  keys(): string[];
}

const box = new AsyncLocalStorage<string>();
export const as = <T,>(tenant: string, fn: () => T): T => box.run(tenant, fn);
const current = (): string => {
  const id = box.getStore();
  if (id === undefined) throw new Error("no tenant resolved: fail closed");
  return id;
};

export function wrap(shared: Map<string, string>, variant: Variant): Cache {
  const sep = variant === "no-separator" ? "" : ":";
  const prefix = (): string => (variant === "no-prefix" ? "" : `${current()}${sep}`);
  return {
    set: (key, value) => void shared.set(`${prefix()}${key}`, value),
    get: (key) => shared.get(`${prefix()}${key}`),
    keys() {
      const mine = prefix();
      const all = [...shared.keys()];
      const chosen = variant === "keys-unfiltered" ? all : all.filter(
        (key) => key.startsWith(mine));
      if (variant === "keys-unstripped") return chosen;
      return chosen.map((key) => (key.startsWith(mine) ? key.slice(mine.length) : key));
    },
  };
}
