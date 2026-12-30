// file: acme-orders/api-nest/src/orders/orders.module.mts
// The order feature. CONFIG, LOGGER and ORDER_STORE come from the global modules, so
// it imports nothing; it declares its controller and exports only the service
// (Section 5.3.6).
import { Module } from "@nestjs/common";
import { TenantOrders } from "../tenant/tenant-orders.mts";
import { TenantModule } from "../tenant/tenant.module.mts";
import { OrdersController } from "./orders.controller.mts";
import { OrdersService } from "./orders.service.mts";

@Module({
  imports: [TenantModule],
  controllers: [OrdersController],
  providers: [OrdersService, TenantOrders],
  exports: [OrdersService],
})
export class OrdersModule {}
