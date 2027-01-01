// file: acme-orders/api-nest/src/audit/order-audit.publisher.mts
// The in-process event of Section 5.8.7 becomes a message to another process: when an
// order is stored, send "order.created" to the audit service. Fire and forget: a
// failure is logged and never reaches the request (Section 5.9.4).
import { Inject, Injectable } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";
import { ClientProxy } from "@nestjs/microservices";
import { firstValueFrom } from "rxjs";
import { getContext } from "../../../server/src/context/request-context.mts";
import type { Logger } from "../../../server/src/log/logger.mts";
import { seal } from "../quote/envelope.mts";
import { TenantContext } from "../tenant/tenant-context.mts";
import { AUDIT_CLIENT, LOGGER } from "../tokens.mts";

@Injectable()
export class OrderAuditPublisher {
  readonly client: ClientProxy;
  readonly tenants: TenantContext;
  readonly logger: Logger;

  constructor(
    @Inject(AUDIT_CLIENT) client: ClientProxy,
    tenants: TenantContext,
    @Inject(LOGGER) logger: Logger,
  ) {
    this.client = client;
    this.tenants = tenants;
    this.logger = logger;
  }

  @OnEvent("order.stored")
  async onStored(event: { ref: string }): Promise<void> {
    // sealed before the first await: the emitter's call still has the request's box
    const message = seal(this.tenants, getContext()?.requestId, { ref: event.ref });
    try {
      await firstValueFrom(this.client.emit("order.created", message));
    } catch (error) {
      this.logger.warn("audit event not sent", { ref: event.ref, error });
    }
  }
}
