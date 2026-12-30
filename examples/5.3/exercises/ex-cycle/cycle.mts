// file: examples/5.3/exercises/ex-cycle/cycle.mts
// Exercise: break one two-service cycle twice (Section 5.3.8).
// The cycle: Orders.summary() needs Invoices.total(); Invoices.total() needs Orders.count().
//   count()   answers 3          total()   answers count() * 10
//   summary() answers "3 orders, total 30"
import { Module } from "@nestjs/common";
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

// 1. `forward`: Orders and Invoices ask each other, broken with forwardRef.
// 2. `extracted`: the shared part moves into a third provider; nobody asks the other.
// Replace the stubs. Both must boot, and answer 3, 30 and "3 orders, total 30".
class StubOrders implements OrdersApi {
  count(): number {
    return 0;
  }
  summary(): string {
    return "TODO";
  }
}
class StubInvoices implements InvoicesApi {
  total(): number {
    return 0;
  }
}
@Module({ providers: [StubOrders, StubInvoices] })
class StubApp {}

export const forward: Variant = {
  root: StubApp,
  orders: StubOrders,
  invoices: StubInvoices,
};
export const extracted: Variant = {
  root: StubApp,
  orders: StubOrders,
  invoices: StubInvoices,
};
