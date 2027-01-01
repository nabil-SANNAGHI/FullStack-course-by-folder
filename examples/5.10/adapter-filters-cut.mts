// file: examples/5.10/adapter-filters-cut.mts
// A cut copy (Section 5.10.5). `ExpressForm` has the shape of the lab's
// `AppExceptionFilter` (acme-orders/api-nest/src/pipeline/app-exception.filter.mts,
// Section 5.5.9): it writes on the raw response with Express's `set`, `status` and
// `json`. `Neutral` says the same thing through the adapter, the only object both
// platforms agree on. The lab's filter calls `handleError`; this copy writes the body.
import { Catch, HttpException, Inject } from "@nestjs/common";
import type { ArgumentsHost, ExceptionFilter } from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";
import type { Response } from "express";

const body = { error: { code: "CUT" } };

@Catch(HttpException)
export class ExpressForm implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    response.set("x-by", "express-form");
    response.status(exception.getStatus()).json(body);
  }
}

@Catch(HttpException)
export class Neutral implements ExceptionFilter {
  readonly #adapter: HttpAdapterHost;
  constructor(@Inject(HttpAdapterHost) adapter: HttpAdapterHost) {
    this.#adapter = adapter;
  }
  catch(exception: HttpException, host: ArgumentsHost): void {
    const { httpAdapter } = this.#adapter;
    const response = host.switchToHttp().getResponse();
    httpAdapter.setHeader(response, "x-by", "neutral");
    httpAdapter.reply(response, body, exception.getStatus());
  }
}
