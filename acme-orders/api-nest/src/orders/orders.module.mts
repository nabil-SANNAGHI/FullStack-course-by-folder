// file: acme-orders/api-nest/src/orders/orders.module.mts
// The order feature. CONFIG, LOGGER and ORDER_REPOSITORY come from the global modules;
// it imports only the event emitter (Section 5.8.7), once for the whole app. It
// declares its controller and exports only the service (Section 5.3.6).
import { Module } from "@nestjs/common";
import { EventEmitterModule } from "@nestjs/event-emitter";
import { OrdersController } from "./orders.controller.mts";
import { OrdersService } from "./orders.service.mts";

@Module({
  imports: [EventEmitterModule.forRoot()],
  controllers: [OrdersController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
