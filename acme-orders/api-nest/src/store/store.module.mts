// file: acme-orders/api-nest/src/store/store.module.mts
// The order store has one owner. Without options this module OWNS it: an async
// provider opens it from DATA_DIR (Section 5.3.5) and StoreCloser closes it when the
// application closes (Section 5.3.9). With `{ store }` it BORROWS one that the caller
// opened and will close (startApp's coordinator does, Section 4.11.11): the value is
// provided and nothing here closes it. Both forms also provide EXPORT_LINES, the
// function that reads the log back (Section 5.4.12). Global, like CoreModule: the
// features that inject ORDER_STORE import nothing.
import { createReadStream } from "node:fs";
import path from "node:path";
import type { Readable } from "node:stream";
import { Inject, Injectable, Module } from "@nestjs/common";
import type { DynamicModule, OnModuleDestroy, Provider } from "@nestjs/common";
import { openOrderStore, LOG_NAME } from "../../../server/src/store/file-store.mts";
import type { OrderStore } from "../../../server/src/store/file-store.mts";
import type { Config } from "../../../server/src/config.mts";
import { CONFIG, EXPORT_LINES, ORDER_STORE } from "../tokens.mts";

export type ExportLines = () => Readable;

export interface StoreOptions {
  readonly store?: OrderStore; // borrowed: never closed by Nest
  readonly exportLines?: ExportLines; // with `store`: how to read its log back
}

// A borrowed store given without exportLines still boots; only the export fails.
const noExport: ExportLines = () => {
  throw new Error("a borrowed store needs exportLines to export");
};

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
    const { store, exportLines = noExport } = options;
    const providers: Provider[] =
      store === undefined
        ? [
            {
              provide: ORDER_STORE,
              inject: [CONFIG],
              useFactory: async (config: Config) => openOrderStore(config.DATA_DIR),
            },
            {
              provide: EXPORT_LINES,
              inject: [CONFIG],
              useFactory: (config: Config): ExportLines => () =>
                createReadStream(path.join(config.DATA_DIR, LOG_NAME)),
            },
            StoreCloser,
          ]
        : [
            { provide: ORDER_STORE, useValue: store },
            { provide: EXPORT_LINES, useValue: exportLines },
          ];
    return {
      module: StoreModule,
      global: true,
      providers,
      exports: [ORDER_STORE, EXPORT_LINES],
    };
  }
}
