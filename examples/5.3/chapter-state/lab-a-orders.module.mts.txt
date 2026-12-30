// file: acme-orders/api-nest/src/orders/orders.module.mts
// The order feature. It imports the modules whose exports it injects, and exports
// only the service: OrderParser stays inside (Section 5.3.6).
import { Module } from "@nestjs/common";
import { CoreModule } from "../core/core.module.mts";
import { StoreModule } from "../store/store.module.mts";
import { OrderParser } from "./order-parser.mts";
import { OrdersService } from "./orders.service.mts";

@Module({
  imports: [StoreModule, CoreModule],
  providers: [OrderParser, OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
