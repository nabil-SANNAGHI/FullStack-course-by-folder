// file: examples/5.7/data-module.mts
// DataModule.register({ adapter }): the host names an adapter, the feature injects
// ORDER_REPOSITORY and cannot tell which one answers.
import "reflect-metadata";
import { Global, Inject, Injectable, Module } from "@nestjs/common";
import type { DynamicModule, OnModuleDestroy, Provider } from "@nestjs/common";
import { DatabaseSync } from "node:sqlite";
import type { OrderRepository } from "./order-repository.mts";
import { createFileAdapter, createMemoryAdapter } from "./three-adapters.mts";
import { createSqliteAdapter } from "./three-adapters.mts";
import type { KeyValueStore } from "./three-adapters.mts";

// Symbols: an interface has no run-time value, so it cannot be a token (Section 5.3.5).
export const ORDER_STORE = Symbol("ORDER_STORE");
export const ORDER_ADAPTER = Symbol("ORDER_ADAPTER");
export const ORDER_REPOSITORY = Symbol("ORDER_REPOSITORY");
export const SQLITE_DB = Symbol("SQLITE_DB");

export type AdapterName = "file" | "memory" | "sqlite";

@Injectable()
class SqliteCloser implements OnModuleDestroy {
  readonly db: DatabaseSync;
  constructor(@Inject(SQLITE_DB) db: DatabaseSync) {
    this.db = db;
  }
  onModuleDestroy(): void {
    if (this.db.isOpen) this.db.close();
  }
}

// The file adapter's key-value store comes from a global module, as in Chapter 5.6.
@Global()
@Module({
  providers: [{ provide: ORDER_STORE, useFactory: (): KeyValueStore => {
    const rows = new Map<string, string>();
    return { get: (k) => rows.get(k), set: (k, v) => void rows.set(k, v),
      keys: () => [...rows.keys()] };
  } }],
  exports: [ORDER_STORE],
})
export class StoreModule {}

function adapterProviders(adapter: AdapterName): Provider[] {
  switch (adapter) {
    case "memory":
      return [{ provide: ORDER_ADAPTER, useFactory: createMemoryAdapter }];
    case "file":
      return [{ provide: ORDER_ADAPTER, inject: [ORDER_STORE],
        useFactory: createFileAdapter }];
    case "sqlite":
      return [
        { provide: SQLITE_DB, useFactory: () => new DatabaseSync(":memory:") },
        SqliteCloser,
        { provide: ORDER_ADAPTER, inject: [SQLITE_DB], useFactory: createSqliteAdapter },
      ];
  }
}

@Module({})
export class DataModule {
  static register(options: { readonly adapter: AdapterName }): DynamicModule {
    return {
      module: DataModule,
      global: true,
      providers: [
        ...adapterProviders(options.adapter),
        { provide: ORDER_REPOSITORY, useExisting: ORDER_ADAPTER },
      ],
      exports: [ORDER_REPOSITORY],
    };
  }
}

export type { OrderRepository };
