// file: acme-orders/api-nest/src/quote/quote.modules.mts
// Two modules: what the API imports to call the quote service and to publish to the
// audit service, and what the service process hosts.
import { Module } from "@nestjs/common";
import type { DynamicModule } from "@nestjs/common";
import { ClientsModule, Transport } from "@nestjs/microservices";
import { AuditHandler } from "../audit/audit.handler.mts";
import { AuditLog } from "../audit/audit-log.mts";
import { OrderAuditPublisher } from "../audit/order-audit.publisher.mts";
import { TenantContext } from "../tenant/tenant-context.mts";
import { AUDIT_CLIENT, QUOTE_CLIENT, QUOTE_DEADLINE_MS } from "../tokens.mts";
import { QuoteClient } from "./quote-client.mts";
import { QuoteHandler } from "./quote.handler.mts";
import { QuoteService } from "./quote.service.mts";
import { QuotesController } from "./quotes.controller.mts";

export interface ServiceAddress {
  readonly host?: string;
  readonly port: number;
}
export interface QuotesOptions {
  readonly quoteService: ServiceAddress;
  readonly auditService: ServiceAddress;
  readonly deadlineMs?: number;
}

const tcp = (a: ServiceAddress) => ({
  transport: Transport.TCP as const,
  options: { host: a.host ?? "127.0.0.1", port: a.port },
});

@Module({})
export class QuotesModule {
  static register(options: QuotesOptions): DynamicModule {
    return {
      module: QuotesModule,
      imports: [ClientsModule.register([
        { name: QUOTE_CLIENT, ...tcp(options.quoteService) },
        { name: AUDIT_CLIENT, ...tcp(options.auditService) },
      ])],
      controllers: [QuotesController],
      providers: [
        { provide: QUOTE_DEADLINE_MS, useValue: options.deadlineMs ?? 2_000 },
        QuoteClient,
        OrderAuditPublisher,
      ],
    };
  }
}

// The service process: both consumers, and a tenant context of its own (a box per
// message). In a real deployment the two would be two processes (Section 5.9.10).
@Module({
  controllers: [QuoteHandler, AuditHandler],
  providers: [TenantContext, QuoteService, AuditLog],
  exports: [AuditLog],
})
export class ServiceModule {}
