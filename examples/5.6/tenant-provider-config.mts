// file: examples/5.6/tenant-provider-config.mts
// A tenant-aware provider and per-tenant configuration (Section 5.6.9): a key prefix
// over one shared store, a `list` that opens its stream lazily (and the eager bug), and
// a tenant registry validated at boot. The store is an in-memory stand-in for the
// borrowed OrderStore; the box is a plain AsyncLocalStorage (Section 5.6.7).
import { AsyncLocalStorage } from "node:async_hooks";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { Inject, Injectable, Module } from "@nestjs/common";
import { ConfigModule, registerAs } from "@nestjs/config";
import type { ConfigType } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import * as z from "zod";

interface Order {
  readonly ref: string;
  readonly tenantId: string; // the body's claim: data, not authority
}

class SharedStore {
  readonly rows = new Map<string, Order>();
  readonly log: string[] = [];
  get(ref: string): Order | undefined {
    return this.rows.get(ref);
  }
  async put(order: Order): Promise<void> {
    this.rows.set(order.ref, order);
    this.log.push(`${JSON.stringify(order)}\n`);
  }
  lines(): Readable {
    return Readable.from(this.log); // fast: every line is ready at once
  }
}

const box = new AsyncLocalStorage<string>();
const as = <T,>(tenant: string, fn: () => T): T => box.run(tenant, fn);
const current = (): string => {
  const id = box.getStore();
  if (id === undefined) throw new Error("no tenant resolved: fail closed");
  return id;
};

const STORE = Symbol("STORE");

@Injectable()
class TenantOrders {
  readonly store: SharedStore;
  constructor(@Inject(STORE) store: SharedStore) {
    this.store = store;
  }
  get(ref: string): Order | undefined {
    const hit = this.store.get(`${current()}:${ref}`);
    return hit === undefined ? undefined : { ...hit, ref };
  }
  put(order: Order): Promise<void> {
    return this.store.put({ ...order, ref: `${current()}:${order.ref}` });
  }
  // Lazy: the readline is created inside the generator, when the first read starts it.
  list(): AsyncIterable<string> {
    const prefix = `${current()}:`; // read now: the box is gone when the stream runs
    const open = (): Readable => this.store.lines();
    return (async function* () {
      for await (const line of createInterface({ input: open() })) {
        const row = JSON.parse(line) as Order;
        if (row.ref.startsWith(prefix)) yield row.ref.slice(prefix.length);
      }
    })();
  }
  // The bug: readline starts reading the moment it is created, before anyone iterates.
  listEager(): AsyncIterable<string> {
    const prefix = `${current()}:`;
    const lines = createInterface({ input: this.store.lines() });
    return (async function* () {
      await new Promise((resolve) => setImmediate(resolve)); // a reader a turn late
      for await (const line of lines) {
        const row = JSON.parse(line) as Order;
        if (row.ref.startsWith(prefix)) yield row.ref.slice(prefix.length);
      }
    })();
  }
}

// Collects the refs; "unfinished" if the stream has not ended after 200 ms.
async function show(source: AsyncIterable<string>): Promise<string> {
  const seen: string[] = [];
  const done = (async () => {
    for await (const ref of source) seen.push(ref);
    return "";
  })();
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<string>((resolve) => {
    timer = setTimeout(() => resolve(" (unfinished after 200 ms)"), 200);
  });
  const note = await Promise.race([done, late]);
  clearTimeout(timer);
  return `[${seen.join(" ")}]${note}`;
}

const store = new SharedStore();
@Module({ providers: [{ provide: STORE, useValue: store }, TenantOrders] })
class OrdersRoot {}
const orders = (await NestFactory.createApplicationContext(OrdersRoot, { logger: false }))
  .get(TenantOrders);

await as("t-acme", () => orders.put({ ref: "PO-1", tenantId: "t-acme" }));
await as("t-acme", () => orders.put({ ref: "PO-2", tenantId: "t-acme" }));
await as("t-globex", () => orders.put({ ref: "PO-1", tenantId: "t-globex" }));
await as("t-acme", () => orders.put({ ref: "PO-3", tenantId: "t-globex" })); // lying body
const read = (ref: string) => as("t-acme", () => orders.get(ref));
console.log(`raw keys: ${[...store.rows.keys()].join(" ")}`);
console.log(`t-acme PO-3 body says: ${read("PO-3")?.tenantId}`);
console.log(`t-globex get PO-3: ${as("t-globex", () => orders.get("PO-3")) ?? "none"}`);
console.log(`t-acme list: ${await show(as("t-acme", () => orders.list()))}`);
console.log(`t-globex list: ${await show(as("t-globex", () => orders.list()))}`);
console.log(`eager t-acme: ${await show(as("t-acme", () => orders.listEager()))}`);
try {
  orders.get("PO-1");
} catch (error) {
  console.log(`no tenant: ${(error as Error).message}`);
}

// Per-tenant configuration: defaults, then the tenant's own value.
const TENANT_ID = /^[a-z][a-z0-9-]{0,31}$/;
const timeout = z.object({ timeoutMs: z.number().int().min(1).max(60_000) });
const registry = z.object({
  defaults: timeout,
  tenants: z.record(z.string().regex(TENANT_ID), timeout.partial()),
});

function settingsFor(raw: unknown) {
  return registerAs("tenantSettings", () => {
    const parsed = registry.safeParse(raw);
    if (!parsed.success) {
      const paths = parsed.error.issues.map((issue) => issue.path.join("."));
      throw new Error(`invalid configuration: ${[...new Set(paths)].join(", ")}`);
    }
    return Object.freeze(parsed.data);
  });
}
type Registry = ConfigType<ReturnType<typeof settingsFor>>;

function rootFor(raw: unknown) {
  const namespace = settingsFor(raw);
  @Injectable()
  class TenantSettings {
    readonly cfg: Registry;
    constructor(@Inject(namespace.KEY) cfg: Registry) {
      this.cfg = cfg;
    }
    timeoutMs(): number {
      const id = box.getStore(); // peek: a public route has no tenant
      if (id === undefined) return this.cfg.defaults.timeoutMs;
      if (!Object.hasOwn(this.cfg.tenants, id)) throw new Error(`unknown tenant ${id}`);
      return { ...this.cfg.defaults, ...this.cfg.tenants[id] }.timeoutMs;
    }
  }
  @Module({
    imports: [ConfigModule.forRoot({ ignoreEnvFile: true, load: [namespace] })],
    providers: [TenantSettings],
  })
  class Root {}
  return { Root, TenantSettings };
}

const good = {
  defaults: { timeoutMs: 10_000 },
  tenants: { "t-acme": {}, "t-globex": { timeoutMs: 25_000 } },
};
const { Root, TenantSettings } = rootFor(good);
const app = await NestFactory.createApplicationContext(Root, { logger: false });
const settings = app.get(TenantSettings);
console.log(`public route: ${settings.timeoutMs()}`);
for (const id of ["t-acme", "t-globex", "t-other", "constructor"]) {
  try {
    console.log(`${id}: ${as(id, () => settings.timeoutMs())}`);
  } catch (error) {
    console.log(`${id}: ${(error as Error).message}`);
  }
}
await app.close();

const bad = [
  ["dotted id", { ...good, tenants: { "acme.corp": {} } }],
  ["path id", { ...good, tenants: { "../etc": {} } }],
  ["timeout 999999", { ...good, tenants: { "t-acme": { timeoutMs: 999_999 } } }],
] as const;
const quiet = { logger: false, abortOnError: false } as const;
for (const [label, raw] of bad) {
  try {
    await NestFactory.createApplicationContext(rootFor(raw).Root, quiet);
    console.log(`${label}: booted`);
  } catch (error) {
    console.log(`${label}: ${(error as Error).message}`);
  }
}
