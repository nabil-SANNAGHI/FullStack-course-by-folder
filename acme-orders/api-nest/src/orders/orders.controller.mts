// file: acme-orders/api-nest/src/orders/orders.controller.mts
// The edge of the order feature in Nest: routes, parameters and status codes, no
// business rule. Each body or query parameter names its schema and its pipe: the
// schema option alone validates nothing, and `coded` gives the contract's error shape,
// `{ error: { code, message } }`, one pipe per place (Section 5.4.7). The export is a
// StreamableFile (Section 5.4.5).
import {
  BadRequestException, Body, Controller, Get, HttpCode, HttpStatus, NotFoundException,
  Param, Post, Query, Res, StandardSchemaValidationPipe, StreamableFile,
} from "@nestjs/common";
import type { SupplierOrder } from "acme-orders";
import type { Response } from "express";
import type { OrderPage } from "../../../api-express/src/orders/service.mts";
import { listQuery, orderBody } from "./orders.dto.mts";
import type { ListQueryDto, OrderBodyDto } from "./orders.dto.mts";
import { OrdersService } from "./orders.service.mts";

const coded = (code: string): StandardSchemaValidationPipe =>
  new StandardSchemaValidationPipe({
    exceptionFactory: (issues) => new BadRequestException(
      { error: { code, message: issues.map((issue) => issue.message).join("; ") } }),
  });

@Controller("orders")
export class OrdersController {
  readonly orders: OrdersService;

  constructor(orders: OrdersService) {
    this.orders = orders;
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body({ schema: orderBody, pipes: [coded("INVALID_ORDER")] }) order: OrderBodyDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ ref: string }> {
    await this.orders.place(order);
    res.location(`/orders/${encodeURIComponent(order.ref)}`);
    return { ref: order.ref };
  }

  @Get()
  list(
    @Query({ schema: listQuery, pipes: [coded("INVALID_QUERY")] }) query: ListQueryDto,
  ): Promise<OrderPage> {
    return this.orders.list(query);
  }

  // Declared before ":ref": "export" would otherwise be read as a ref (Section 5.4.2).
  @Get("export")
  exportAll(): StreamableFile {
    return new StreamableFile(this.orders.exportLines(), {
      type: "application/x-ndjson",
    });
  }

  @Get(":ref")
  one(@Param("ref") ref: string): SupplierOrder {
    const order = this.orders.find(ref);
    if (order === undefined) {
      throw new NotFoundException({ error: { code: "NOT_FOUND" } });
    }
    return order;
  }
}
