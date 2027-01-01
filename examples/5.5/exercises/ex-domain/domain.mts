// file: examples/5.5/exercises/ex-domain/domain.mts
// Exercise: a filter for one domain error (Section 5.5.9).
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

// 1. StockFilter answers 409 { error: { code: "OUT_OF_STOCK" } } for an OutOfStock and
//    nothing else: no message, no sku, and every other error keeps its own answer.
//    The starter catches everything and answers 500.
@Catch()
export class StockFilter implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost): void {
    void error;
    host.switchToHttp().getResponse<Response>().status(500).json({});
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
