// file: acme-orders/api-nest/src/orders/orders.module.mts
// The order feature. CONFIG, LOGGER and ORDER_REPOSITORY come from the global modules,
// so it imports nothing; it declares its controller and exports only the service
// (Section 5.3.6).
import { Module } from "@nestjs/common";
import { OrdersController } from "./orders.controller.mts";
import { OrdersService } from "./orders.service.mts";

@Module({
  controllers: [OrdersController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
