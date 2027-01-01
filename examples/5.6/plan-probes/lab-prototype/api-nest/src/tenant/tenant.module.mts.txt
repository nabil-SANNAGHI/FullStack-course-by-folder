// file: acme-orders/api-nest/src/tenant/tenant.module.mts
// Global, like CoreModule: the guard, the filter, the interceptor and the orders all need
// the context. It mounts the empty box on every path, so any app that imports it has one.
import { Global, Module } from "@nestjs/common";
import type { MiddlewareConsumer, NestModule } from "@nestjs/common";
import { TenantBox, TenantContext } from "./tenant-context.mts";
import { TenantSettings } from "./tenant-settings.mts";

@Global()
@Module({
  providers: [TenantContext, TenantSettings],
  exports: [TenantContext, TenantSettings],
})
export class TenantModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(TenantBox).forRoutes("{*splat}");
  }
}
