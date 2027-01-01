// file: acme-orders/api-nest/src/quote/quote.handler.mts
// The quote service's door: a message pattern, an envelope in, a Quote out. Every
// failure leaves as an RpcException with a stable code (Section 5.9.5).
import { Controller } from "@nestjs/common";
import { MessagePattern, Payload, RpcException } from "@nestjs/microservices";
import type { Quote } from "acme-orders";
import { TenantContext } from "../tenant/tenant-context.mts";
import { open } from "./envelope.mts";
import type { Envelope } from "./envelope.mts";
import { quoteBody } from "./quote.dto.mts";
import type { QuoteBodyDto } from "./quote.dto.mts";
import { QuoteService } from "./quote.service.mts";

@Controller()
export class QuoteHandler {
  readonly service: QuoteService;
  readonly tenants: TenantContext;

  constructor(service: QuoteService, tenants: TenantContext) {
    this.service = service;
    this.tenants = tenants;
  }

  @MessagePattern("quote")
  quote(@Payload() message: Envelope<QuoteBodyDto>): Promise<Quote> {
    return open<unknown, Quote>(this.tenants, message, (payload) => {
      const parsed = quoteBody.safeParse(payload);
      if (!parsed.success) {
        throw new RpcException({
          code: "INVALID_INPUT",
          message: parsed.error.issues[0]?.message ?? "bad quote",
        });
      }
      try {
        return this.service.price(parsed.data);
      } catch (error) {
        if (error instanceof RangeError) {
          throw new RpcException({ code: "INVALID_INPUT", message: error.message });
        }
        throw error;
      }
    });
  }

  // the readiness check of this service (Section 5.9.7)
  @MessagePattern("ping")
  ping(): "pong" {
    return "pong";
  }
}
