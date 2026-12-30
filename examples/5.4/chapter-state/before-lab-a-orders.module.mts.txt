// file: acme-orders/api-nest/src/orders/orders.module.mts
// The order feature. CONFIG, LOGGER and ORDER_STORE come from the global modules, so
// it imports nothing; it exports only the service: OrderParser stays inside
// (Section 5.3.6).
import { Module } from "@nestjs/common";
import { OrderParser } from "./order-parser.mts";
import { OrdersService } from "./orders.service.mts";

@Module({
  providers: [OrderParser, OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
