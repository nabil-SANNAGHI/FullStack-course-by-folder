// file: acme-orders/web/src/api/client.ts
import type { Product } from "../catalog/ProductCard.tsx";
import type { CheckoutInput } from "../checkout/schema.ts";
import type { Money } from "../domain/money.ts";
import type { Order } from "../orders/OrderTable.tsx";

// fetch's shape: the browser's fetch, or the fake server's, fits here.
export type FetchFn = (path: string, init?: RequestInit) => Promise<Response>;

// What the client sends: the checkout fields, product ids and quantities. No prices,
// no totals.
export type OrderInput = CheckoutInput & {
  readonly lines: readonly { readonly productId: string; readonly quantity: number }[];
};

export type ApiClient = {
  getProducts: (tenantId: string, signal?: AbortSignal) => Promise<readonly Product[]>;
  getOrders: (tenantId: string, signal?: AbortSignal) => Promise<readonly Order[]>;
  searchOrders: (
    tenantId: string,
    text: string,
    signal?: AbortSignal,
  ) => Promise<readonly Order[]>;
  getOrder: (tenantId: string, orderId: string, signal?: AbortSignal) => Promise<Order>;
  placeOrder: (tenantId: string, input: OrderInput) => Promise<Order>;
};

// An answer the server gave on purpose: a status that is not 2xx, with its message.
export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

// Type guards: a response is outside data, so its shape is checked before it is cached.
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isMoney = (value: unknown): value is Money =>
  isRecord(value) &&
  Number.isSafeInteger(value.amountMinor) &&
  typeof value.currency === "string";

const isProduct = (value: unknown): value is Product =>
  isRecord(value) &&
  typeof value.id === "string" &&
  typeof value.name === "string" &&
  typeof value.description === "string" &&
  isMoney(value.price);

const statuses: readonly unknown[] = ["pending", "paid", "shipped"];

const isOrder = (value: unknown): value is Order =>
  isRecord(value) &&
  typeof value.id === "string" &&
  typeof value.customer === "string" &&
  typeof value.placedAt === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(value.placedAt) &&
  statuses.includes(value.status) &&
  isMoney(value.total);

const listOf =
  <T>(isItem: (value: unknown) => value is T) =>
  (value: unknown): value is readonly T[] =>
    Array.isArray(value) && value.every(isItem);

async function call<T>(
  fetchFn: FetchFn,
  path: string,
  init: RequestInit,
  isValid: (value: unknown) => value is T,
): Promise<T> {
  const response = await fetchFn(path, init);
  const body: unknown = await response.json();
  if (!response.ok) {
    const message = isRecord(body) && typeof body.error === "string" ? body.error : "";
    throw new ApiError(response.status, message || `HTTP ${response.status}`);
  }
  if (!isValid(body)) throw new TypeError(`unexpected response shape from ${path}`);
  return body;
}

export function createApiClient(fetchFn: FetchFn): ApiClient {
  const base = (tenantId: string) => `/api/tenants/${encodeURIComponent(tenantId)}`;
  return {
    getProducts: (tenantId, signal) =>
      call(fetchFn, `${base(tenantId)}/products`, { signal }, listOf(isProduct)),
    getOrders: (tenantId, signal) =>
      call(fetchFn, `${base(tenantId)}/orders`, { signal }, listOf(isOrder)),
    // The text is encoded, so "&" or "#" in a search cannot change the request.
    searchOrders: (tenantId, text, signal) => {
      const query = new URLSearchParams({ q: text });
      const path = `${base(tenantId)}/orders?${query}`;
      return call(fetchFn, path, { signal }, listOf(isOrder));
    },
    getOrder: (tenantId, orderId, signal) => {
      const path = `${base(tenantId)}/orders/${encodeURIComponent(orderId)}`;
      return call(fetchFn, path, { signal }, isOrder);
    },
    placeOrder: (tenantId, input) =>
      call(
        fetchFn,
        `${base(tenantId)}/orders`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(input),
        },
        isOrder,
      ),
  };
}
