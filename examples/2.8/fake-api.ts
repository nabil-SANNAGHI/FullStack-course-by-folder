// file: examples/2.8/fake-api.ts
// Chapter 2.8's in-process fake API for examples (no network, no React): Chapter
// 2.7's API plus addNote. Each call waits `latencyMs`, records itself in `log`,
// can be made to fail with failNext(n), rejects with the signal's reason when aborted,
// and returns fresh copies of the data.
export type Product = { id: string; name: string; priceMinor: number; stock: number };
export type Order = {
  id: string;
  customer: string;
  productId: string;
  quantity: number;
  totalMinor: number; // computed by the server from its own price
  status: "placed" | "shipped";
};
export type OrderInput = { customer: string; productId: string; quantity: number };
export type Note = { orderId: string; text: string; draft: boolean };

type TenantData = { products: Product[]; orders: Order[]; notes: Note[] };

function seed(): Record<string, TenantData> {
  return {
    "acme-us": {
      products: [
        { id: "mug", name: "Mug", priceMinor: 1200, stock: 40 },
        { id: "lamp", name: "Lamp", priceMinor: 4500, stock: 3 },
      ],
      orders: [
        order("A-1001", "Ada", "mug", 2, 2400),
        order("A-1002", "Linus", "lamp", 1, 4500),
      ],
      notes: [],
    },
    "acme-jp": {
      products: [{ id: "tea", name: "Tea set", priceMinor: 3800, stock: 12 }],
      orders: [order("J-2001", "Yuki", "tea", 1, 3800)],
      notes: [],
    },
  };
}

function order(id: string, customer: string, productId: string, quantity: number,
  totalMinor: number): Order {
  return { id, customer, productId, quantity, totalMinor, status: "placed" };
}

export type FakeApiOptions = {
  latencyMs?: number; // delay of every call (default 50); can be changed later
  failures?: number; // how many of the first calls fail (default 0)
};

export function createFakeApi(options: FakeApiOptions = {}) {
  const data = seed();
  let failuresLeft = options.failures ?? 0;
  let nextId = 1003;

  function tenant(tenantId: string): TenantData {
    const found = data[tenantId];
    if (found === undefined) throw new Error(`unknown tenant ${tenantId}`);
    return found;
  }

  // Waits, then fails if failNext asked for it, then runs `answer` on the server data.
  function call<T>(name: string, signal: AbortSignal | undefined, answer: () => T) {
    api.log.push(name);
    return new Promise<T>((resolve, reject) => {
      if (signal?.aborted) return reject(signal.reason);
      const onAbort = () => {
        clearTimeout(timer);
        reject(signal?.reason);
      };
      const timer = setTimeout(() => {
        signal?.removeEventListener("abort", onAbort);
        if (failuresLeft > 0) {
          failuresLeft -= 1;
          return reject(new Error(`fake API: ${name} failed`));
        }
        try {
          resolve(structuredClone(answer())); // a copy, as a network response would be
        } catch (error) {
          reject(error);
        }
      }, api.latencyMs);
      signal?.addEventListener("abort", onAbort, { once: true });
    });
  }

  const api = {
    latencyMs: options.latencyMs ?? 50,
    log: [] as string[], // one entry per call, in start order
    get calls(): number {
      return api.log.length;
    },
    failNext(count: number): void {
      failuresLeft = count;
    },
    getProducts(tenantId: string, signal?: AbortSignal): Promise<Product[]> {
      return call(`getProducts ${tenantId}`, signal, () => tenant(tenantId).products);
    },
    getOrders(tenantId: string, signal?: AbortSignal): Promise<Order[]> {
      return call(`getOrders ${tenantId}`, signal, () => tenant(tenantId).orders);
    },
    // Orders whose id or customer contains `text`, ignoring case.
    searchOrders(tenantId: string, text: string, signal?: AbortSignal): Promise<Order[]> {
      const needle = text.toLowerCase();
      return call(`searchOrders ${tenantId} "${text}"`, signal, () =>
        tenant(tenantId).orders.filter((o) =>
          `${o.id} ${o.customer}`.toLowerCase().includes(needle)));
    },
    getOrder(tenantId: string, id: string, signal?: AbortSignal): Promise<Order> {
      return call(`getOrder ${tenantId} ${id}`, signal, () => {
        const found = tenant(tenantId).orders.find((o) => o.id === id);
        if (found === undefined) throw new Error(`order ${id} not found`);
        return found;
      });
    },
    placeOrder(tenantId: string, input: OrderInput, signal?: AbortSignal) {
      return call(`placeOrder ${tenantId}`, signal, (): Order => {
        const { products, orders } = tenant(tenantId);
        const product = products.find((p) => p.id === input.productId);
        if (product === undefined) throw new Error(`unknown product ${input.productId}`);
        const totalMinor = product.priceMinor * input.quantity; // the server's price
        const created = order(`${tenantId === "acme-jp" ? "J" : "A"}-${nextId++}`,
          input.customer, product.id, input.quantity, totalMinor);
        orders.push(created);
        return created;
      });
    },
    // Saves a note on an order; a draft is kept but not shown to the warehouse.
    addNote(tenantId: string, note: Note, signal?: AbortSignal): Promise<Note> {
      const kind = note.draft ? "draft" : "note";
      return call(`addNote ${tenantId} ${note.orderId} ${kind} "${note.text}"`, signal,
        () => {
          const { orders, notes } = tenant(tenantId);
          if (!orders.some((o) => o.id === note.orderId)) {
            throw new Error(`order ${note.orderId} not found`);
          }
          notes.push(note);
          return note;
        });
    },
  };
  return api;
}

export type FakeApi = ReturnType<typeof createFakeApi>;
