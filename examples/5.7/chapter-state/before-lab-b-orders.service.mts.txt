// file: acme-orders/api-nest/src/orders/orders.service.mts
// What the order feature does: no HTTP, and no storage. It uses the OrderRepository port
// (Section 5.7.2); which adapter answers is the host's choice. The port is asynchronous,
// so `find` is too, and the cursor check of the shared service is restated over it.
import { Inject, Injectable } from "@nestjs/common";
import { AppError } from "acme-orders";
import type { SupplierOrder } from "acme-orders";
import type { OrderPage } from "../../../api-express/src/orders/service.mts";
import { encodeCursor } from "../../../server/src/codec/cursor.mts";
import type { Logger } from "../../../server/src/log/logger.mts";
import type { OrderRepository } from "../data/order-repository.mts";
import { LOGGER, ORDER_REPOSITORY } from "../tokens.mts";
import type { ListQueryDto } from "./orders.dto.mts";

@Injectable()
export class OrdersService {
  readonly logger: Logger;
  readonly repository: OrderRepository;

  constructor(
    @Inject(LOGGER) logger: Logger,
    @Inject(ORDER_REPOSITORY) repository: OrderRepository,
  ) {
    this.logger = logger;
    this.repository = repository;
  }

  async place(order: SupplierOrder): Promise<void> {
    await this.repository.put(order);
    this.logger.info("order placed", { ref: order.ref });
  }

  find(ref: string): Promise<SupplierOrder | undefined> {
    return this.repository.get(ref);
  }

  // A cursor is a position and the ref found there; a ref that is not the one stored at
  // that position means the cursor was forged or the data moved.
  async list({ cursor, limit }: ListQueryDto): Promise<OrderPage> {
    if (cursor !== undefined) {
      const at = await this.repository.list(cursor.createdAtMs - 1, 1);
      if (cursor.createdAtMs < 1 || at.items[0]?.order.ref !== cursor.id) {
        throw new AppError("INVALID_INPUT", "cursor does not match");
      }
    }
    const page = await this.repository.list(cursor?.createdAtMs ?? 0, limit);
    const items = page.items.map((e) => e.order);
    const last = page.items.at(-1);
    if (last === undefined || !page.more) return { items };
    const next = encodeCursor({ createdAtMs: last.position, id: last.order.ref });
    return { items, next };
  }

  exportLines(): ReturnType<OrderRepository["exportLines"]> {
    return this.repository.exportLines();
  }
}
