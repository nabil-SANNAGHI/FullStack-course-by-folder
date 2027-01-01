// file: acme-orders/api-nest/src/quote/quotes.controller.mts
// POST /quotes: the HTTP edge of the quote service. A route, a schema, no pricing.
import { All, Body, Controller, HttpCode, HttpStatus, Post } from "@nestjs/common";
import type { Quote } from "acme-orders";
import { MethodNotAllowed } from "../pipeline/method-not-allowed.mts";
import { QuoteClient } from "./quote-client.mts";
import { quoteBody } from "./quote.dto.mts";
import type { QuoteBodyDto } from "./quote.dto.mts";

@Controller("quotes")
export class QuotesController {
  readonly quotes: QuoteClient;

  constructor(quotes: QuoteClient) {
    this.quotes = quotes;
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  quote(@Body({ schema: quoteBody }) body: QuoteBodyDto): Promise<Quote> {
    return this.quotes.quote(body);
  }

  @All()
  other(): never {
    throw new MethodNotAllowed("POST");
  }
}
