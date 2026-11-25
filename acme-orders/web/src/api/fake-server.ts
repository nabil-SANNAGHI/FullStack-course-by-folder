// file: acme-orders/web/src/api/fake-server.ts
// An in-process stand-in for the Acme Orders HTTP API, until Part 07 builds the real
// one. It speaks fetch's language (paths, RequestInit, Response), so client.ts cannot
// tell the difference, and it owns its data: totals come from its own prices.
import { cartTotals, MAX_QUANTITY } from "../cart/cartReducer.ts";
import type { CartLine } from "../cart/CartLines.tsx";
import type { Product } from "../catalog/ProductCard.tsx";
import { checkoutSchema } from "../checkout/schema.ts";
import type { Order } from "../orders/OrderTable.tsx";
import { generateOrders } from "../perf/generateOrders.ts";

export type TenantSeed = {
  readonly orderPrefix: string; // "A": new orders get ids such as "A-1004"
  readonly nextOrderNumber: number; // the number in the next new order's id
  readonly products: readonly Product[];
  readonly orders: readonly Order[];
};

const usd = (amountMinor: number) => ({ amountMinor, currency: "USD" });
const jpy = (amountMinor: number) => ({ amountMinor, currency: "JPY" });

// Moved here from App.tsx and demoOrders.ts: the data now lives "on the server".
export const demoSeed: Readonly<Record<string, TenantSeed>> = {
  "acme-demo": {
    orderPrefix: "A",
    nextOrderNumber: 1004,
    products: [
      { id: "p-100", name: "Stoneware mug", description: "350 ml, dishwasher safe.",
        price: usd(1499) },
      { id: "p-200", name: "Desk lamp", description: "Warm LED, 3 brightness levels.",
        price: usd(4900) },
    ],
    orders: [
      { id: "A-1001", customer: "Bayside Cafe", placedAt: "2026-11-18",
        status: "shipped", total: usd(12_450) },
      { id: "A-1002", customer: "Alder Books", placedAt: "2026-11-20", status: "paid",
        total: usd(3_998) },
      { id: "A-1003", customer: "Cobalt Gym", placedAt: "2026-11-19",
        status: "pending", total: usd(48_000) },
    ],
  },
  "acme-jp": {
    orderPrefix: "J",
    nextOrderNumber: 2003,
    products: [
      { id: "p-500", name: "Tea bowl", description: "Hand-glazed, 400 ml.",
        price: jpy(2200) },
    ],
    orders: [
      { id: "J-2001", customer: "Hikari Bakery", placedAt: "2026-11-21", status: "paid",
        total: jpy(15_800) },
      { id: "J-2002", customer: "Aozora Hotel", placedAt: "2026-11-17",
        status: "shipped", total: jpy(214_500) },
    ],
  },
  // A big tenant for measuring the order table (Section 2.10.8): generated, the same
  // 5,000 orders on every load.
  "acme-bulk": {
    orderPrefix: "B",
    nextOrderNumber: 15001,
    products: [
      { id: "p-800", name: "Paper cups", description: "Box of 500, compostable.",
        price: usd(3900) },
      { id: "p-810", name: "Napkins", description: "Box of 2,000, recycled.",
        price: usd(2450) },
    ],
    orders: generateOrders(5000, { prefix: "B", currency: "USD", startNumber: 10001 }),
  },
};

export type FakeServerOptions = {
  seed?: Readonly<Record<string, TenantSeed>>; // tenant id to data; demoSeed by default
  latencyMs?: number; // delay before every answer; 0 (still a timer) by default
  failureRate?: number; // share of requests answered with 503, from 0 to 1
  random?: () => number; // decides those failures; a test passes a fixed function
  today?: () => string; // the date stamped on new orders, for example "2026-11-23"
};

export type FakeServer = {
  fetch: (path: string, init?: RequestInit) => Promise<Response>;
  failNext: (count: number) => void; // the next `count` requests get a 503
  readonly requests: readonly string[]; // "GET /api/tenants/acme-demo/orders", in order
};

export const TAX_RATE_BPS = 825; // the server's rate; the client's figure is a preview

// The UTC calendar date of this instant, in the ISO form the order table sorts by.
const utcToday = () => new Date().toISOString().slice(0, 10);

const json = (status: number, body: unknown) => Response.json(body, { status });
const failure = (status: number, error: string) => json(status, { error });

// Resolves after `ms` on a timer; rejects with the signal's reason if it aborts first.
function delay(ms: number, signal: AbortSignal | null | undefined): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

// What the server keeps per tenant: its seed, the orders so far, the next id number.
type TenantState = { seed: TenantSeed; orders: Order[]; nextNumber: number };

type LineInput = { productId: string; quantity: number };

// The body is data from outside the server, so it is checked like any other input.
function readLines(body: unknown): LineInput[] | null {
  if (typeof body !== "object" || body === null || !("lines" in body)) return null;
  const { lines } = body;
  if (!Array.isArray(lines) || lines.length === 0) return null;
  const valid = lines.every(
    (line: unknown) =>
      typeof line === "object" &&
      line !== null &&
      "productId" in line &&
      typeof line.productId === "string" &&
      "quantity" in line &&
      Number.isInteger(line.quantity) &&
      Number(line.quantity) >= 1 &&
      Number(line.quantity) <= MAX_QUANTITY,
  );
  return valid ? lines : null;
}

export function createFakeServer(options: FakeServerOptions = {}): FakeServer {
  const { latencyMs = 0, failureRate = 0, random = Math.random, today = utcToday } =
    options;
  // A deep copy per server: every test (and the app) starts from the same data.
  const tenants = new Map<string, TenantState>(
    Object.entries(structuredClone(options.seed ?? demoSeed)).map(([id, seed]) => [
      id,
      { seed, orders: [...seed.orders], nextNumber: seed.nextOrderNumber },
    ]),
  );
  const requests: string[] = [];
  let failuresLeft = 0;

  function placeOrder(tenant: TenantState, body: unknown): Response {
    const { seed } = tenant;
    const input = readLines(body);
    if (input === null) return failure(400, "expected lines of productId and quantity");
    const lines: CartLine[] = [];
    for (const { productId, quantity } of input) {
      const product = seed.products.find((candidate) => candidate.id === productId);
      if (product === undefined) return failure(400, `unknown product "${productId}"`);
      // The price is the server's own; nothing price-like in the body is read.
      lines.push({ productId, name: product.name, quantity, unitPrice: product.price });
    }
    const totals = cartTotals(lines, TAX_RATE_BPS);
    if (totals === null) return failure(400, "an order needs at least one line");
    // The form's own schema, checked again: a script can skip the form entirely.
    const checkout = checkoutSchema.safeParse(body);
    if (!checkout.success) {
      return failure(400, checkout.error.issues[0]?.message ?? "invalid checkout");
    }
    const order: Order = {
      id: `${seed.orderPrefix}-${tenant.nextNumber}`,
      customer: checkout.data.customer, // trimmed; e-mail and note: checked, not kept
      placedAt: today(),
      status: "pending",
      total: totals.total,
    };
    tenant.nextNumber += 1;
    tenant.orders.push(order);
    return json(201, order);
  }

  async function handle(path: string, init: RequestInit = {}): Promise<Response> {
    const method = init.method ?? "GET";
    requests.push(`${method} ${path}`);
    await delay(latencyMs, init.signal);
    if (failuresLeft > 0) {
      failuresLeft -= 1;
      return failure(503, "service unavailable (simulated)");
    }
    if (random() < failureRate) return failure(503, "service unavailable (simulated)");
    const url = new URL(path, "http://fake.invalid"); // splits the path from ?q=
    const match = /^\/api\/tenants\/([^/]+)\/(products|orders)(?:\/([^/]+))?$/.exec(
      url.pathname,
    );
    const tenant = tenants.get(decodeURIComponent(match?.[1] ?? ""));
    if (match === null || tenant === undefined) return failure(404, `no ${path}`);
    const [, , resource, orderId] = match;
    if (method === "GET" && resource === "orders" && orderId !== undefined) {
      const order = tenant.orders.find(({ id }) => id === decodeURIComponent(orderId));
      return order === undefined ? failure(404, `no ${path}`) : json(200, order);
    }
    if (orderId !== undefined) return failure(404, `no ${path}`);
    if (method === "GET" && resource === "orders") {
      // Case-insensitive search on the id and the customer; no text means all orders.
      const text = (url.searchParams.get("q") ?? "").toLowerCase();
      const found = tenant.orders.filter(({ id, customer }) =>
        `${id} ${customer}`.toLowerCase().includes(text),
      );
      return json(200, found);
    }
    if (method === "GET") return json(200, tenant.seed.products);
    if (method === "POST" && resource === "orders") {
      let body: unknown;
      try {
        body = JSON.parse(String(init.body));
      } catch {
        return failure(400, "the body is not JSON");
      }
      return placeOrder(tenant, body);
    }
    return failure(405, `${method} is not allowed on ${path}`);
  }

  return {
    fetch: handle,
    failNext: (count) => {
      failuresLeft = count;
    },
    requests,
  };
}
