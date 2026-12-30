// file: examples/5.6/isolation-tests.mts
// Isolation tests and what they cannot prove (Section 5.6.10): a prefix wrapper over one
// shared store in four variants, a suite that kills the leaks, weak tests that pass
// while leaking, and a structural guard that sees an injection but not an import.
import "reflect-metadata";
import { AsyncLocalStorage } from "node:async_hooks";
import { Inject, Injectable } from "@nestjs/common";

interface Order {
  readonly ref: string;
  readonly note: string;
}

class SharedStore {
  readonly rows = new Map<string, Order>();
  readonly log: string[] = [];
  get(ref: string): Order | undefined {
    return this.rows.get(ref);
  }
  put(order: Order): void {
    this.rows.set(order.ref, order);
    this.log.push(JSON.stringify(order));
  }
  lines(): string[] {
    return [...this.log];
  }
}

const box = new AsyncLocalStorage<string>();
const as = <T,>(tenant: string, fn: () => T): T => box.run(tenant, fn);
const current = (): string => {
  const id = box.getStore();
  if (id === undefined) throw new Error("no tenant resolved: fail closed");
  return id;
};

type Variant = "correct" | "no-prefix" | "export-unfiltered" | "no-separator";
interface Repo {
  put(order: Order): void;
  get(ref: string): Order | undefined;
  list(): string[];
}

function wrap(store: SharedStore, variant: Variant): Repo {
  const sep = variant === "no-separator" ? "" : ":";
  const prefix = (): string => (variant === "no-prefix" ? "" : `${current()}${sep}`);
  return {
    put: (order) => store.put({ ...order, ref: `${prefix()}${order.ref}` }),
    get(ref) {
      const hit = store.get(`${prefix()}${ref}`);
      return hit === undefined ? undefined : { ...hit, ref };
    },
    list() {
      const mine = prefix();
      const refs = store.lines().map((line) => (JSON.parse(line) as Order).ref);
      const chosen = variant === "export-unfiltered" ? refs : refs.filter(
        (ref) => ref.startsWith(mine));
      return chosen.map((ref) => (ref.startsWith(mine) ? ref.slice(mine.length) : ref));
    },
  };
}

const order = (ref: string, note = "x"): Order => ({ ref, note });
const A = "t-acme";
const B = "t-globex";
type Check = (repo: Repo) => boolean;

// Strong: two tenants, the same ref, each direction, the export, and colliding ids.
const strong: Record<string, Check> = {
  read: (r) => {
    as(A, () => r.put(order("PO-1")));
    return as(B, () => r.get("PO-1")) === undefined;
  },
  overwrite: (r) => {
    as(A, () => r.put(order("PO-2", "acme")));
    as(B, () => r.put(order("PO-2", "globex")));
    return as(A, () => r.get("PO-2"))?.note === "acme"
      && as(B, () => r.get("PO-2"))?.note === "globex";
  },
  list: (r) => {
    as(A, () => r.put(order("PO-3")));
    as(B, () => r.put(order("PO-4")));
    const mine = as(A, () => r.list());
    return mine.length === 1 && mine[0] === "PO-3"; // exactly one, and only mine
  },
  collide: (r) => {
    as("t-a", () => r.put(order("PO-5")));
    as("t-ab", () => r.put(order("PO-6")));
    return as("t-a", () => r.list()).join() === "PO-5";
  },
};

// Weak: each passes while a variant leaks.
const fixture: Repo = { put: () => {}, get: () => undefined, list: () => ["PO-1"] };
const weak: Record<string, Check> = {
  oneTenant: (r) => {
    as(A, () => r.put(order("PO-1", "acme")));
    return as(A, () => r.get("PO-1"))?.note === "acme";
  },
  vacuous: (r) => as(A, () => r.list()).every((ref) => ref.startsWith("PO-")),
  fixture: () => fixture.list().length === 1, // never touches the wrapper
};

const variants: Variant[] = ["correct", "no-prefix", "export-unfiltered", "no-separator"];
const names = [...Object.keys(strong), ...Object.keys(weak)];
const head = names.map((name) => name.padEnd(9)).join(" ");
console.log(`${"".padEnd(18)} ${head}`.trimEnd());
for (const variant of variants) {
  const row = [...Object.values(strong), ...Object.values(weak)].map((check) =>
    (check(wrap(new SharedStore(), variant)) ? "pass" : "FAIL").padEnd(9));
  console.log(`${variant.padEnd(18)} ${row.join(" ")}`.trimEnd());
}

// A structural guard: which classes inject the raw store token?
const RAW = Symbol("RAW");
const raw = new SharedStore();
@Injectable()
class TenantOrders {
  readonly store: SharedStore;
  constructor(@Inject(RAW) store: SharedStore) {
    this.store = store;
  }
}
@Injectable()
class Injects {
  readonly store: SharedStore;
  constructor(@Inject(RAW) store: SharedStore) {
    this.store = store;
  }
}
@Injectable()
class Imports {
  read(): number {
    return raw.lines().length; // the module-level store, no injection
  }
}
const tokens = (cls: object): unknown[] =>
  ((Reflect.getMetadata("self:paramtypes", cls) ?? []) as { param: unknown }[])
    .map((entry) => entry.param);
as(A, () => wrap(raw, "correct").put(order("PO-1")));
as(B, () => wrap(raw, "correct").put(order("PO-1")));
for (const cls of [TenantOrders, Injects, Imports]) {
  const bad = tokens(cls).includes(RAW) && cls !== TenantOrders;
  console.log(`${cls.name.padEnd(13)} tokens ${JSON.stringify(tokens(cls).map(String))}`
    + ` -> ${bad ? "VIOLATION" : "allowed"}`);
}
console.log(`Imports reads ${new Imports().read()} lines of both tenants, guard silent`);
