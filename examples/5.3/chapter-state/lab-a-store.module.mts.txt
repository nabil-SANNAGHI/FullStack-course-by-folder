// file: acme-orders/api-nest/src/store/store.module.mts
// StoreModule owns the order store: an async provider opens it from DATA_DIR (Nest
// waits for the promise, Section 5.3.5), and the module class closes it when the
// application closes (Section 5.3.9). Nest does not close a provider's value for you.
import { Inject, Module } from "@nestjs/common";
import type { OnModuleDestroy } from "@nestjs/common";
import { openOrderStore } from "../../../server/src/store/file-store.mts";
import type { OrderStore } from "../../../server/src/store/file-store.mts";
import type { Config } from "../../../server/src/config.mts";
import { CoreModule } from "../core/core.module.mts";
import { CONFIG, ORDER_STORE } from "../tokens.mts";

@Module({
  imports: [CoreModule],
  providers: [
    {
      provide: ORDER_STORE,
      inject: [CONFIG],
      useFactory: async (config: Config) => openOrderStore(config.DATA_DIR),
    },
  ],
  exports: [ORDER_STORE],
})
export class StoreModule implements OnModuleDestroy {
  readonly store: OrderStore;

  constructor(@Inject(ORDER_STORE) store: OrderStore) {
    this.store = store;
  }

  async onModuleDestroy(): Promise<void> {
    await this.store.close();
  }
}
