// file: acme-orders/api-nest/src/orders/orders.service.mts
// What the order feature does: no HTTP. The core service of api-express does the work
// (find, list with its cursor, the export); this class injects its store and logger by
// token and logs a placed order. It takes an order a pipe has already validated, so
// OrderParser is gone. The log is read from DATA_DIR, as startApp reads it.
import { createReadStream } from "node:fs";
import path from "node:path";
import { Inject, Injectable } from "@nestjs/common";
import type { SupplierOrder } from "acme-orders";
import { storeRepository } from "../../../api-express/src/orders/repository.mts";
import { createOrderService } from "../../../api-express/src/orders/service.mts";
import type {
  OrderPage, OrderService,
} from "../../../api-express/src/orders/service.mts";
import type { Config } from "../../../server/src/config.mts";
import type { Logger } from "../../../server/src/log/logger.mts";
import { LOG_NAME } from "../../../server/src/store/file-store.mts";
import type { OrderStore } from "../../../server/src/store/file-store.mts";
import { CONFIG, LOGGER, ORDER_STORE } from "../tokens.mts";
import type { ListQueryDto } from "./orders.dto.mts";

@Injectable()
export class OrdersService {
  readonly orders: OrderService;
  readonly logger: Logger;

  constructor(
    @Inject(ORDER_STORE) store: OrderStore,
    @Inject(LOGGER) logger: Logger,
    @Inject(CONFIG) config: Config,
  ) {
    const lines = () => createReadStream(path.join(config.DATA_DIR, LOG_NAME));
    this.orders = createOrderService(storeRepository(store, lines));
    this.logger = logger;
  }

  async place(order: SupplierOrder): Promise<void> {
    await this.orders.place(order);
    this.logger.info("order placed", { ref: order.ref });
  }

  find(ref: string): SupplierOrder | undefined {
    return this.orders.find(ref);
  }

  list(query: ListQueryDto): Promise<OrderPage> {
    return this.orders.list(query);
  }

  exportLines(): ReturnType<OrderService["exportLines"]> {
    return this.orders.exportLines();
  }
}
