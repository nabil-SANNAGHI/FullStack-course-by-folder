// file: acme-orders/api-nest/src/quote/quote-client.mts
// The API's side of the wire: one method, a deadline, and a translation of every way the
// call can fail into an AppError the HTTP pipeline already maps (Sections 5.9.4, 5.9.5).
import { Inject, Injectable } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { AppError } from "acme-orders";
import type { Quote } from "acme-orders";
import { firstValueFrom, timeout } from "rxjs";
import { getContext } from "../../../server/src/context/request-context.mts";
import { TenantContext } from "../tenant/tenant-context.mts";
import { QUOTE_CLIENT, QUOTE_DEADLINE_MS } from "../tokens.mts";
import { seal } from "./envelope.mts";
import type { QuoteBodyDto } from "./quote.dto.mts";

const isCoded = (e: unknown): e is { code: string; message: string } =>
  typeof e === "object" && e !== null && "code" in e && "message" in e;

@Injectable()
export class QuoteClient {
  readonly client: ClientProxy;
  readonly tenants: TenantContext;
  readonly deadlineMs: number;

  constructor(
    @Inject(QUOTE_CLIENT) client: ClientProxy,
    tenants: TenantContext,
    @Inject(QUOTE_DEADLINE_MS) deadlineMs: number,
  ) {
    this.client = client;
    this.tenants = tenants;
    this.deadlineMs = deadlineMs;
  }

  async quote(body: QuoteBodyDto): Promise<Quote> {
    const message = seal(this.tenants, getContext()?.requestId, body);
    try {
      return await firstValueFrom(
        this.client.send<Quote, typeof message>("quote", message)
          .pipe(timeout(this.deadlineMs)),
      );
    } catch (error) {
      if (isCoded(error) && error.code === "INVALID_INPUT") {
        throw new AppError("INVALID_INPUT", error.message);
      }
      if (error instanceof Error && error.name === "TimeoutError") {
        throw new AppError("SUPPLIER_UNAVAILABLE",
          "the quote service did not answer in time", { retryable: true, cause: error });
      }
      if (error instanceof Error &&
          /ECONNREFUSED|Connection closed/.test(error.message)) {
        throw new AppError("SUPPLIER_UNAVAILABLE",
          "the quote service is unavailable", { retryable: true, cause: error });
      }
      throw error; // a bug, or an error nobody planned for: the pipeline answers 500
    }
  }
}
