// file: acme-orders/src/index.mts
// The public API of the Acme Orders core: what other code may import (as
// "acme-orders") and rely on. Everything not exported here is internal and may change.
// No top-level await anywhere in this graph: CommonJS code loads it with require(esm),
// which fails on one (Section 1.8.5).
import type { Order } from "./orders/order.mts";

export { Order } from "./orders/order.mts";
export type { OrderSnapshot, OrderStatus } from "./orders/order.mts";
export { orderId, sku, tenantId } from "./domain/ids.mts";
export type { Brand, OrderId, Sku, TenantId } from "./domain/ids.mts";
export { addMoney, formatMoney, money, parseMoney } from "./domain/money.mts";
export type { Money } from "./domain/money.mts";
export { createPricer } from "./orders/pricing.mts";
export type {
  PricedLine,
  Pricer,
  PricerDeps,
  PricingPolicy,
  Quote,
} from "./orders/pricing.mts";
export {
  ImportError,
  importFromSupplier,
  importOrders,
} from "./orders/import-orders.mts";
export type { ImportOptions } from "./orders/import-orders.mts";
export type { FeedPage, SupplierFeed } from "./orders/supplier-feed.mts";
export { parseSupplierOrder } from "./orders/order-input.mts";
export type { SupplierLine, SupplierOrder } from "./orders/order-input.mts";
export { AppError, ValidationError } from "#lib/errors.mts";
export type { ErrorCode } from "#lib/errors.mts";
export { KeyedLock } from "#lib/lock.mts";
export { err, ok } from "#lib/result.mts";
export type { Err, Ok, Result } from "#lib/result.mts";
export { createOrderEvents } from "./orders/order-events.mts";
export type { OrderEventMap } from "./orders/order-events.mts";

// The CSV module loads on the first call only; later calls reuse the module map entry.
export async function exportOrdersCsv(orders: readonly Order[]): Promise<string> {
  const { ordersToCsv } = await import("./orders/export-csv.mts");
  return ordersToCsv(orders);
}
