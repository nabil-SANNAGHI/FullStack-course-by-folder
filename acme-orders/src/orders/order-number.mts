// file: acme-orders/src/orders/order-number.mts
// Order numbers such as "A-1001". Every counter lives in a closure, never at module
// level, so tenants and tests cannot share one. The numbers are branded ids
// (Section 1.10.9).
import { orderId } from "../domain/ids.mts";
import type { OrderId, TenantId } from "../domain/ids.mts";

export interface OrderNumberSource {
  readonly next: () => OrderId; // "A-1001", then "A-1002", ...
  readonly peek: () => number; // the number the next call to next() will use
}

export interface OrderNumberOptions {
  readonly prefix: string; // "A" gives "A-1001"
  readonly start?: number; // the first number; 1001 when left out
}

const DEFAULT_START = 1001; // matches the web app's ids ("A-1001")

export function createOrderNumberSource(
  options: OrderNumberOptions,
): OrderNumberSource {
  const start = options.start ?? DEFAULT_START;
  if (!Number.isInteger(start) || start < 1) {
    throw new RangeError(`start must be a positive integer, got ${start}`);
  }
  const prefix = options.prefix; // read once: a deliberate snapshot
  let nextNumber = start; // one binding per call: private to this source
  return {
    next: () => {
      const orderNumber = orderId(`${prefix}-${nextNumber}`);
      nextNumber += 1;
      return orderNumber;
    },
    peek: () => nextNumber,
  };
}

export function createTenantOrderNumbers(
  prefixFor: (tenantId: TenantId) => string,
): (tenantId: TenantId) => OrderId {
  const sources = new Map<TenantId, OrderNumberSource>(); // tenant id -> its source
  return (tenantId) => {
    let source = sources.get(tenantId);
    if (source === undefined) {
      source = createOrderNumberSource({ prefix: prefixFor(tenantId) });
      sources.set(tenantId, source);
    }
    return source.next();
  };
}
