// file: examples/5.6/solutions/ex-break/break.mts
// Solution of examples/5.6/exercises/ex-break/break.mts.
import { AsyncLocalStorage } from "node:async_hooks";

export interface Repo {
  put(ref: string, note: string): void;
  get(ref: string): string | undefined;
  list(): string[];
}

const box = new AsyncLocalStorage<string>();
export const as = <T,>(tenant: string, fn: () => T): T => box.run(tenant, fn);
const current = (): string => {
  const id = box.getStore();
  if (id === undefined) throw new Error("no tenant resolved: fail closed");
  return id;
};

// The correct wrapper: every key carries `<tenant>:`, and `list` keeps only its own.
export function correct(rows: Map<string, string>): Repo {
  return {
    put: (ref, note) => void rows.set(`${current()}:${ref}`, note),
    get: (ref) => rows.get(`${current()}:${ref}`),
    list: () => [...rows.keys()].filter((key) => key.startsWith(`${current()}:`))
      .map((key) => key.slice(current().length + 1)),
  };
}

// The leak is the listing only, and only at a prefix boundary: `list` matches the
// tenant id without the `:`, so "t-a" also lists "t-ab:PO-6". `get` still isolates.
export function broken(rows: Map<string, string>): Repo {
  return {
    ...correct(rows),
    list: () => [...rows.keys()].filter((key) => key.startsWith(current()))
      .map((key) => key.slice(current().length + 1)),
  };
}

// Given: the four tests. Each returns true when isolation holds.
export const suite: Record<string, (repo: Repo) => boolean> = {
  read: (r) => {
    as("t-acme", () => r.put("PO-1", "acme"));
    return as("t-globex", () => r.get("PO-1")) === undefined;
  },
  overwrite: (r) => {
    as("t-acme", () => r.put("PO-2", "acme"));
    as("t-globex", () => r.put("PO-2", "globex"));
    return as("t-acme", () => r.get("PO-2")) === "acme";
  },
  list: (r) => {
    as("t-acme", () => r.put("PO-3", "x"));
    as("t-globex", () => r.put("PO-4", "x"));
    return as("t-acme", () => r.list()).join() === "PO-3";
  },
  collide: (r) => {
    as("t-a", () => r.put("PO-5", "x"));
    as("t-ab", () => r.put("PO-6", "x"));
    return as("t-a", () => r.list()).join() === "PO-5";
  },
};
