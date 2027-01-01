// file: acme-orders/api-nest/src/quote/quote.service.mts
// The pricing rules of Part 01 behind a class the service owns: the core `createPricer`,
// with the clock and the log handed in.
import { Inject, Injectable } from "@nestjs/common";
import { createPricer } from "acme-orders";
import type { Pricer, PricingPolicy, Quote } from "acme-orders";
import { sku } from "../../../src/domain/ids.mts";
import type { Logger } from "../../../server/src/log/logger.mts";
import { LOGGER } from "../tokens.mts";
import type { QuoteBodyDto } from "./quote.dto.mts";

export const POLICY: PricingPolicy = {
  currency: "EUR",
  promotions: [{
    code: "SAVE5", minSubtotalMinor: 5_000, amountOffMinor: 500, percentOffBps: 0,
    startsAtMs: 0, endsAtMs: 4_000_000_000_000,
  }],
  shippingMinor: 500,
  freeShippingFromMinor: 10_000,
};

@Injectable()
export class QuoteService {
  readonly pricer: Pricer;

  constructor(@Inject(LOGGER) logger: Logger) {
    this.pricer = createPricer(POLICY, {
      now: () => Date.now(),
      log: (message) => logger.info(message),
    });
  }

  price(body: QuoteBodyDto): Quote {
    return this.pricer(body.lines.map((l) => ({
      sku: sku(l.sku), quantity: l.quantity, unitPriceMinor: l.unitPriceMinor,
    })));
  }
}
