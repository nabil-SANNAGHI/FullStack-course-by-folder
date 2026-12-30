// file: acme-orders/api-nest/src/store/store.module.mts
// The order store has one owner. Without options this module OWNS it: an async
// provider opens it from DATA_DIR (Section 5.3.5) and StoreCloser closes it when the
// application closes (Section 5.3.9). With `{ store }` it BORROWS one that the caller
// opened and will close (startApp's coordinator does, Section 4.11.11): the value is
// provided and nothing here closes it. Global, like CoreModule: the features that
// inject ORDER_STORE import nothing.
import { Inject, Injectable, Module } from "@nestjs/common";
import type { DynamicModule, OnModuleDestroy, Provider } from "@nestjs/common";
import { openOrderStore } from "../../../server/src/store/file-store.mts";
import type { OrderStore } from "../../../server/src/store/file-store.mts";
import type { Config } from "../../../server/src/config.mts";
import { CONFIG, ORDER_STORE } from "../tokens.mts";

export interface StoreOptions {
  readonly store?: OrderStore; // borrowed: never closed by Nest
}

// Nest calls the hooks of every provider, so the closing lives in a provider that only
// the owning form lists.
@Injectable()
class StoreCloser implements OnModuleDestroy {
  readonly store: OrderStore;

  constructor(@Inject(ORDER_STORE) store: OrderStore) {
    this.store = store;
  }

  async onModuleDestroy(): Promise<void> {
    await this.store.close();
  }
}

@Module({})
export class StoreModule {
  static forRoot(options: StoreOptions = {}): DynamicModule {
    const { store } = options;
    const providers: Provider[] =
      store === undefined
        ? [
            {
              provide: ORDER_STORE,
              inject: [CONFIG],
              useFactory: async (config: Config) => openOrderStore(config.DATA_DIR),
            },
            StoreCloser,
          ]
        : [{ provide: ORDER_STORE, useValue: store }];
    return { module: StoreModule, global: true, providers, exports: [ORDER_STORE] };
  }
}
