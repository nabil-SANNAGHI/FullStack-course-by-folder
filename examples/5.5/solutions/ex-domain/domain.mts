// file: examples/5.5/solutions/ex-domain/domain.mts
// Solution of examples/5.5/exercises/ex-domain/domain.mts.
import {
  Catch, Controller, Get, NotFoundException, Post, UseFilters,
} from "@nestjs/common";
import type { ArgumentsHost, ExceptionFilter } from "@nestjs/common";
import type { Response } from "express";

export class OutOfStock extends Error {
  readonly sku: string;
  constructor(sku: string) {
    super(`no stock for ${sku}`);
    this.name = "OutOfStock";
    this.sku = sku;
  }
}

@Catch(OutOfStock)
export class StockFilter implements ExceptionFilter<OutOfStock> {
  catch(_error: OutOfStock, host: ArgumentsHost): void {
    host.switchToHttp().getResponse<Response>().status(409)
      .json({ error: { code: "OUT_OF_STOCK" } });
  }
}

// Given: three routes under the filter.
@UseFilters(StockFilter)
@Controller("stock")
export class Stock {
  @Post("reserve") reserve(): unknown {
    throw new OutOfStock("S-1");
  }
  @Get("missing") missing(): unknown {
    throw new NotFoundException();
  }
  @Get("boom") boom(): unknown {
    throw new Error("db password is hunter2");
  }
}
