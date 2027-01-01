// file: examples/5.7/exercises/ex-after-commit/receive.mts
// Exercise: an event after the commit, on a second route (Section 5.7.8).
import "reflect-metadata";
import { Controller, HttpCode, HttpStatus, Inject, Post, Query } from "@nestjs/common";
import type { SupplierOrder } from "../../../../acme-orders/src/index.mts";
import type {
  OrderRepository,
} from "../../../../acme-orders/api-nest/src/data/order-repository.mts";
import {
  TransactionManager,
} from "../../../../acme-orders/api-nest/src/data/transaction.mts";
import {
  Transactional,
} from "../../../../acme-orders/api-nest/src/data/transactional.mts";
import { ORDER_REPOSITORY } from "../../../../acme-orders/api-nest/src/tokens.mts";
import { emit } from "./events.mts";

const one = (ref: string, lines: SupplierOrder["lines"]): SupplierOrder =>
  ({ ref, tenantId: "t1", currency: "EUR", lines });
const mug = [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }];
const none = [{ sku: "MUG", quantity: 0, unitPrice: "9.50" }]; // the domain refuses it

@Controller("receipts")
export class Receipts {
  readonly repository: OrderRepository;
  readonly transactions: TransactionManager;

  constructor(
    @Inject(ORDER_REPOSITORY) repository: OrderRepository,
    transactions: TransactionManager,
  ) {
    this.repository = repository;
    this.transactions = transactions;
  }

  // 1. `emit` runs before the unit commits: when the second order is refused (`?bad=1`
  //    gives it a quantity of 0) the event was already sent for orders that were never
  //    stored. Send it after the commit instead, and only when there was one.
  @Post()
  @Transactional()
  @HttpCode(HttpStatus.CREATED)
  async receive(@Query("bad") bad?: string): Promise<{ received: number }> {
    await this.repository.put(one("R-1", mug));
    await this.repository.put(one("R-2", bad === undefined ? mug : none));
    emit("received 2");
    return { received: 2 };
  }
}
