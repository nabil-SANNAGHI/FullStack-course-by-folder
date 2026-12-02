// file: acme-orders/src/orders/order.mts
// The Order class: private state, invariants enforced by its methods, and runPlugin,
// which shows tenant plugins a read-only view of a snapshot. Amounts are integer
// minor units in the order's currency (Section 1.4.5). Plain Error and RangeError
// become coded error classes in Chapter 1.7.
import { money } from "../domain/money.mts";
import type { Money } from "../domain/money.mts";
import { readOnlyHandler } from "../lib/read-only-view.mts";
import { subtotalOf } from "./pricing.mts";
import type { PricedLine } from "./pricing.mts";

export type OrderStatus = "draft" | "placed" | "cancelled";

// Plain data, built fresh by every snapshot() call. Not frozen: the read-only view's
// get trap returns proxies for nested objects, which a frozen target forbids.
export interface OrderSnapshot {
  readonly id: string;
  readonly tenantId: string;
  readonly currency: string;
  readonly status: OrderStatus;
  readonly lines: readonly PricedLine[];
  readonly subtotalMinor: number;
}

export class Order {
  static readonly MAX_LINES = 50;

  readonly id: string;
  readonly tenantId: string;
  readonly currency: string; // every line is priced in it
  #status: OrderStatus = "draft";
  #lines: PricedLine[] = [];

  constructor(id: string, tenantId: string, currency: string) {
    this.id = id;
    this.tenantId = tenantId;
    this.currency = money(0, currency).currency; // RangeError for a malformed code
  }

  get status(): OrderStatus {
    return this.#status;
  }

  // Copies of the lines: callers never reach the private array or its objects.
  get lines(): readonly PricedLine[] {
    return this.#lines.map((line) => ({ ...line }));
  }

  get subtotalMinor(): number {
    return subtotalOf(this.#lines);
  }

  get subtotal(): Money {
    return money(this.subtotalMinor, this.currency);
  }

  addLine(line: PricedLine): void {
    this.#assertDraft("add a line");
    if (!Number.isInteger(line.quantity) || line.quantity < 1) {
      throw new RangeError(`quantity of ${line.sku} must be a positive integer`);
    }
    subtotalOf([line]); // throws RangeError for a bad unit price
    if (this.#lines.length >= Order.MAX_LINES) {
      throw new RangeError(`order ${this.id} already has ${Order.MAX_LINES} lines`);
    }
    this.#lines.push({ ...line }); // a copy: the caller keeps its own object
  }

  place(): void {
    this.#assertDraft("place");
    if (this.#lines.length === 0) {
      throw new Error(`order ${this.id} has no lines`);
    }
    this.#status = "placed";
  }

  // Idempotent: calling it twice has the same effect as once (Section 1.2.5).
  cancel(): void {
    this.#status = "cancelled";
  }

  snapshot(): OrderSnapshot {
    return {
      id: this.id,
      tenantId: this.tenantId,
      currency: this.currency,
      status: this.#status,
      lines: this.lines, // already copies
      subtotalMinor: this.subtotalMinor,
    };
  }

  #assertDraft(action: string): void {
    if (this.#status !== "draft") {
      throw new Error(`cannot ${action}: order ${this.id} is ${this.#status}`);
    }
  }
}

// A plugin reads an order and returns messages such as warnings or labels.
export type OrderPlugin = (order: OrderSnapshot) => readonly string[];

// A proxy of a snapshot, not of the instance: the getters would throw on #private
// reads through a proxy (Section 1.3.7), and the plugin must not reach place().
export function runPlugin(order: Order, plugin: OrderPlugin): readonly string[] {
  // the type argument tells TypeScript what the proxy looks like (Chapter 1.11)
  const view = new Proxy<OrderSnapshot>(order.snapshot(), readOnlyHandler);
  return plugin(view);
}
