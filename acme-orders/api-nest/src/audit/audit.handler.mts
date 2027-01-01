// file: acme-orders/api-nest/src/audit/audit.handler.mts
// An event pattern: nobody waits for this handler, so it replies with nothing and an
// error in it is only logged by the service (Sections 5.9.3, 5.9.4).
import { Controller } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { getContext } from "../../../server/src/context/request-context.mts";
import { open } from "../quote/envelope.mts";
import type { Envelope } from "../quote/envelope.mts";
import { TenantContext } from "../tenant/tenant-context.mts";
import { AuditLog } from "./audit-log.mts";

@Controller()
export class AuditHandler {
  readonly log: AuditLog;
  readonly tenants: TenantContext;

  constructor(log: AuditLog, tenants: TenantContext) {
    this.log = log;
    this.tenants = tenants;
  }

  @EventPattern("order.created")
  created(@Payload() message: Envelope<{ ref: string }>): Promise<void> {
    return open<{ ref: string }, void>(this.tenants, message, (payload) => {
      this.log.record({
        tenant: this.tenants.current(),
        requestId: getContext()?.requestId ?? "none",
        ref: payload.ref,
      });
    });
  }
}
