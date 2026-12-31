// file: acme-orders/api-nest/src/tenant/tenant-orders.mts
// The orders of ONE tenant over the one shared store: the key is "<tenant>:<ref>", the
// reference the caller sees has no prefix, and the export holds only this tenant's lines.
// It implements the repository the order service already uses, so the service does not
// know there are tenants. The raw store is injected here and nowhere else (a test reads
// the injection metadata to keep it so).
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { Inject, Injectable } from "@nestjs/common";
import type { SupplierOrder } from "acme-orders";
import { storeRepository } from "../../../api-express/src/orders/repository.mts";
import type {
  OrderRepository, RepoPage,
} from "../../../api-express/src/orders/repository.mts";
import type { OrderStore } from "../../../server/src/store/file-store.mts";
import type { ExportLines } from "../store/store.module.mts";
import { EXPORT_LINES, ORDER_STORE } from "../tokens.mts";
import { TenantContext } from "./tenant-context.mts";

@Injectable()
export class TenantOrders implements OrderRepository {
  readonly store: OrderStore;
  readonly lines: ExportLines;
  readonly context: TenantContext;
  readonly listing: OrderRepository;

  constructor(
    @Inject(ORDER_STORE) store: OrderStore,
    @Inject(EXPORT_LINES) lines: ExportLines,
    context: TenantContext,
  ) {
    this.store = store;
    this.lines = lines;
    this.context = context;
    // list() of the shared repository reads exportLines(): give it this tenant's lines
    this.listing = storeRepository(store, () => this.exportLines());
  }

  get(ref: string): SupplierOrder | undefined {
    const found = this.store.get(`${this.context.current()}:${ref}`);
    return found === undefined ? undefined : { ...found, ref };
  }

  put(order: SupplierOrder): Promise<void> {
    return this.store.put({ ...order, ref: `${this.context.current()}:${order.ref}` });
  }

  list(afterPosition: number, limit: number): Promise<RepoPage> {
    return this.listing.list(afterPosition, limit);
  }

  exportLines(): Readable {
    const prefix = `${this.context.current()}:`; // read now: the stream is read later
    const open = this.lines;
    return Readable.from(async function* () {
      // opened here, not above: a line read before anyone iterates would be lost
      for await (const line of createInterface({ input: open() })) {
        const row = JSON.parse(line) as { ref: string };
        if (row.ref.startsWith(prefix)) {
          yield `${JSON.stringify({ ...row, ref: row.ref.slice(prefix.length) })}\n`;
        }
      }
    }());
  }
}
