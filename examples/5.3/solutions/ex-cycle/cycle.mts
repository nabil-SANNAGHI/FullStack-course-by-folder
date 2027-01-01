// file: examples/5.3/solutions/ex-cycle/cycle.mts
// Solution of examples/5.3/exercises/ex-cycle/cycle.mts.
import { forwardRef, Inject, Injectable, Module } from "@nestjs/common";
import type { Type } from "@nestjs/common";

export interface OrdersApi {
  count(): number;
  summary(): string;
}
export interface InvoicesApi {
  total(): number;
}
export interface Variant {
  root: new () => unknown;
  orders: Type<OrdersApi>;
  invoices: Type<InvoicesApi>;
}

@Injectable()
class OrdersF implements OrdersApi {
  readonly invoices: InvoicesApi;
  constructor(@Inject(forwardRef(() => InvoicesF)) invoices: InvoicesApi) {
    this.invoices = invoices;
  }
  count(): number {
    return 3;
  }
  summary(): string {
    return `${this.count()} orders, total ${this.invoices.total()}`;
  }
}
@Injectable()
class InvoicesF implements InvoicesApi {
  readonly orders: OrdersApi;
  constructor(@Inject(forwardRef(() => OrdersF)) orders: OrdersApi) {
    this.orders = orders;
  }
  total(): number {
    return this.orders.count() * 10;
  }
}
@Module({ providers: [OrdersF, InvoicesF] })
class ForwardApp {}

@Injectable()
class Ledger {
  count(): number {
    return 3;
  }
  total(): number {
    return this.count() * 10;
  }
}
@Injectable()
class OrdersX implements OrdersApi {
  readonly ledger: Ledger;
  constructor(ledger: Ledger) {
    this.ledger = ledger;
  }
  count(): number {
    return this.ledger.count();
  }
  summary(): string {
    return `${this.count()} orders, total ${this.ledger.total()}`;
  }
}
@Injectable()
class InvoicesX implements InvoicesApi {
  readonly ledger: Ledger;
  constructor(ledger: Ledger) {
    this.ledger = ledger;
  }
  total(): number {
    return this.ledger.total();
  }
}
@Module({ providers: [Ledger, OrdersX, InvoicesX] })
class ExtractedApp {}

export const forward: Variant = {
  root: ForwardApp,
  orders: OrdersF,
  invoices: InvoicesF,
};
export const extracted: Variant = {
  root: ExtractedApp,
  orders: OrdersX,
  invoices: InvoicesX,
};
