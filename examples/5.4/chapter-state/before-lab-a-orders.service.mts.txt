// file: acme-orders/api-nest/src/orders/orders.service.mts
// What the order feature does: no HTTP, no file. The store and the logger are
// interfaces, so they are injected by token; OrderParser is a class, so it is injected
// by type, and its place in the parameter list is what `design:paramtypes` records.
import { Inject, Injectable } from "@nestjs/common";
import type { SupplierOrder } from "acme-orders";
import type { OrderStore } from "../../../server/src/store/file-store.mts";
import type { Logger } from "../../../server/src/log/logger.mts";
import { LOGGER, ORDER_STORE } from "../tokens.mts";
import { OrderParser } from "./order-parser.mts";

export type PlaceResult =
  | { readonly ok: true; readonly ref: string }
  | { readonly ok: false; readonly message: string };

@Injectable()
export class OrdersService {
  readonly store: OrderStore;
  readonly logger: Logger;
  readonly parser: OrderParser;

  constructor(
    @Inject(ORDER_STORE) store: OrderStore,
    @Inject(LOGGER) logger: Logger,
    parser: OrderParser,
  ) {
    this.store = store;
    this.logger = logger;
    this.parser = parser;
  }

  async place(raw: unknown): Promise<PlaceResult> {
    const parsed = this.parser.parse(raw);
    if (!parsed.ok) return { ok: false, message: parsed.error.message };
    await this.store.put(parsed.value);
    this.logger.info("order placed", { ref: parsed.value.ref });
    return { ok: true, ref: parsed.value.ref };
  }

  find(ref: string): SupplierOrder | undefined {
    return this.store.get(ref);
  }
}
