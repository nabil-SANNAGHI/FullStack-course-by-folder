// file: acme-orders/api-nest/src/app.module.mts
// The root module: the application is the graph under it. No controller yet (Chapter
// 5.4), and not hosted by startApp yet (Lab B, Section 5.3.12).
import { Module } from "@nestjs/common";
import { CoreModule } from "./core/core.module.mts";
import { OrdersModule } from "./orders/orders.module.mts";
import { StoreModule } from "./store/store.module.mts";

@Module({ imports: [CoreModule, StoreModule, OrdersModule] })
export class AppModule {}
