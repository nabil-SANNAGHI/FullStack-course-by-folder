// file: acme-orders/api-nest/src/data/data.module.mts
// Chooses the adapter: the host says which one, the rest of the app injects
// ORDER_REPOSITORY and cannot tell (Section 5.7.3; the dynamic module of Section 5.3.7
// and the custom providers of Section 5.3.5). Global, like CoreModule and StoreModule.
import { DatabaseSync } from "node:sqlite";
import { Inject, Injectable, Module } from "@nestjs/common";
import type { DynamicModule, OnModuleDestroy, Provider } from "@nestjs/common";
import type { OrderStore } from "../../../server/src/store/file-store.mts";
import type { ExportLines } from "../store/store.module.mts";
import { TenantContext } from "../tenant/tenant-context.mts";
import { TenantModule } from "../tenant/tenant.module.mts";
import {
  EXPORT_LINES, ORDER_ADAPTER, ORDER_REPOSITORY, ORDER_STORE,
} from "../tokens.mts";
import { createFileAdapter } from "./file-adapter.mts";
import { createMemoryAdapter } from "./memory-adapter.mts";
import type { OrderRepository, TenantSource } from "./order-repository.mts";
import { createSqliteAdapter } from "./sqlite-adapter.mts";
import { CurrentUnit, TransactionManager, UnitRepository } from "./transaction.mts";

export type AdapterName = "file" | "memory" | "sqlite";

export interface DataOptions {
  readonly adapter: AdapterName;
  readonly filename?: string; // sqlite only; ":memory:" when absent
}

export const SQLITE_DB = Symbol("SQLITE_DB");

// A hook needs a class: the owning module closes the handle it opened.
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

const tenantOf = (context: TenantContext): TenantSource => () => context.current();

function adapterProviders(options: DataOptions): Provider[] {
  switch (options.adapter) {
    case "memory":
      return [{
        provide: ORDER_ADAPTER,
        inject: [TenantContext],
        useFactory: (context: TenantContext): OrderRepository =>
          createMemoryAdapter({ tenant: tenantOf(context) }),
      }];
    case "file":
      return [{
        provide: ORDER_ADAPTER,
        inject: [ORDER_STORE, EXPORT_LINES, TenantContext],
        useFactory: (store: OrderStore, lines: ExportLines, context: TenantContext) =>
          createFileAdapter({ store, lines, tenant: tenantOf(context) }),
      }];
    case "sqlite":
      return [
        {
          provide: SQLITE_DB,
          useFactory: () => new DatabaseSync(options.filename ?? ":memory:"),
        },
        SqliteCloser,
        {
          provide: ORDER_ADAPTER,
          inject: [SQLITE_DB, TenantContext],
          useFactory: (db: DatabaseSync, context: TenantContext) =>
            createSqliteAdapter({ db, tenant: tenantOf(context) }),
        },
      ];
  }
}

@Module({})
export class DataModule {
  static register(options: DataOptions): DynamicModule {
    return {
      module: DataModule,
      global: true,
      imports: [TenantModule],
      providers: [
        ...adapterProviders(options),
        CurrentUnit,
        TransactionManager,
        // the feature gets the unit of work, which stores through the raw adapter
        {
          provide: ORDER_REPOSITORY,
          inject: [ORDER_ADAPTER, CurrentUnit],
          useFactory: (adapter: OrderRepository, current: CurrentUnit) =>
            new UnitRepository(adapter, current),
        },
      ],
      exports: [ORDER_REPOSITORY, TransactionManager],
    };
  }
}
