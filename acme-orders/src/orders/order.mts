// file: acme-orders/src/orders/order.mts
// The Order class: private state, invariants enforced by its methods, and runPlugin,
// which shows tenant plugins a read-only view of a snapshot. Amounts are integer
// minor units in the order's currency (Section 1.4.5). Plain Error and RangeError
// become coded error classes in Chapter 1.7. The status lives in an OrderState
// (Section 1.10.9): every change goes through transition().
import { money } from "../domain/money.mts";
import type { Money } from "../domain/money.mts";
import { readOnlyHandler } from "#lib/read-only-view.mts";
import type { OrderId, TenantId } from "../domain/ids.mts";
import { transition } from "./order-state.mts";
import type { OrderEvent, OrderState } from "./order-state.mts";
import { subtotalOf } from "./pricing.mts";
import type { PricedLine } from "./pricing.mts";

// Written out by hand: deriving it from OrderState is Chapter 1.11. The getter below
// does not compile if the two lists drift apart.
export type OrderStatus = "draft" | "placed" | "shipped" | "cancelled";

// Plain data, built fresh by every snapshot() call. Not frozen: the read-only view's
// get trap returns proxies for nested objects, which a frozen target forbids.
export interface OrderSnapshot {
  readonly id: OrderId;
  readonly tenantId: TenantId;
  readonly currency: string;
  readonly status: OrderStatus;
  readonly lines: readonly PricedLine[];
  readonly subtotalMinor: number;
}

export class Order {
  static readonly MAX_LINES = 50;

  readonly id: OrderId;
  readonly tenantId: TenantId;
  readonly currency: string; // every line is priced in it
  #state: OrderState;
  #lines: PricedLine[] = [];

  constructor(id: OrderId, tenantId: TenantId, currency: string) {
    this.id = id;
    this.tenantId = tenantId;
    this.#state = { status: "draft", id };
    this.currency = money(0, currency).currency; // RangeError for a malformed code
  }

  get status(): OrderStatus {
    return this.#state.status;
  }

  get state(): OrderState {
    return this.#state;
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
    if (this.#state.status === "draft" && this.#lines.length === 0) {
      throw new Error(`order ${this.id} has no lines`);
    }
    this.#apply({ type: "place" });
  }

  ship(trackingNumber: string): void {
    this.#apply({ type: "ship", trackingNumber });
  }

  // Idempotent: calling it twice has the same effect as once (Section 1.2.5).
  cancel(reason = "cancelled"): void {
    this.#apply({ type: "cancel", reason });
  }

  snapshot(): OrderSnapshot {
    return {
      id: this.id,
      tenantId: this.tenantId,
      currency: this.currency,
      status: this.#state.status,
      lines: this.lines, // already copies
      subtotalMinor: this.subtotalMinor,
    };
  }

  // Runs the event through transition(); a refusal is thrown as its ValidationError.
  #apply(event: OrderEvent): void {
    const result = transition(this.#state, event);
    if (!result.ok) throw result.error;
    this.#state = result.state;
  }

  #assertDraft(action: string): void {
    if (this.#state.status !== "draft") {
      throw new Error(`cannot ${action}: order ${this.id} is ${this.#state.status}`);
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
