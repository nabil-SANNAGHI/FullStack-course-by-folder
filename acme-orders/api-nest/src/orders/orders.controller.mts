// file: acme-orders/api-nest/src/orders/orders.controller.mts
// The edge of the order feature in Nest: routes, parameters and status codes, no
// business rule. A parameter names its schema and nothing else: the global ContractPipe
// validates it and picks the code (Section 5.5.8), the global guard authenticates, and
// @Roles(["staff"]) narrows the export. The export is a StreamableFile (Section 5.4.5).
// Each @All() after the real routes of a path answers every other method with 405.
// POST /orders/batch exists in this app only; the Express app has no such route.
import {
  All, Body, Controller, Get, HttpCode, HttpStatus, NotFoundException, Param, Post,
  Query, Res, StreamableFile,
} from "@nestjs/common";
import type { SupplierOrder } from "acme-orders";
import type { Response } from "express";
import type { OrderPage } from "../../../api-express/src/orders/service.mts";
import { Roles } from "../auth/metadata.mts";
import { Transactional } from "../data/transactional.mts";
import { MethodNotAllowed } from "../pipeline/method-not-allowed.mts";
import { batchBody, listQuery, orderBody } from "./orders.dto.mts";
import type { BatchBodyDto, ListQueryDto, OrderBodyDto } from "./orders.dto.mts";
import { OrdersService } from "./orders.service.mts";

@Controller("orders")
export class OrdersController {
  readonly orders: OrdersService;

  constructor(orders: OrdersService) {
    this.orders = orders;
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body({ schema: orderBody }) order: OrderBodyDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ ref: string }> {
    await this.orders.place(order);
    res.location(`/orders/${encodeURIComponent(order.ref)}`);
    return { ref: order.ref };
  }

  // One unit: every order is stored, or none. The interceptor opens the unit around
  // this handler, and placeMany would open one itself, so the mark is the HTTP-edge form
  // of the same thing (Section 5.7.12). A body of zero or over 100 orders, or with a ref
  // twice, is a 400. A ref named "batch" is shadowed by this route (Section 5.4.2).
  @Post("batch")
  @Transactional()
  @HttpCode(HttpStatus.CREATED)
  async createBatch(
    @Body({ schema: batchBody }) body: BatchBodyDto,
  ): Promise<{ stored: number }> {
    await this.orders.placeMany(body.orders);
    return { stored: body.orders.length };
  }

  @All("batch")
  otherOnBatch(): never {
    throw new MethodNotAllowed("POST");
  }

  @Get()
  list(@Query({ schema: listQuery }) query: ListQueryDto): Promise<OrderPage> {
    return this.orders.list(query);
  }

  @All()
  otherOnRoot(): never {
    throw new MethodNotAllowed("GET, POST");
  }

  // Declared before ":ref": "export" would otherwise be read as a ref (Section 5.4.2).
  @Get("export")
  @Roles(["staff"])
  exportAll(): StreamableFile {
    return new StreamableFile(this.orders.exportLines(), {
      type: "application/x-ndjson",
    });
  }

  @All("export")
  otherOnExport(): never {
    throw new MethodNotAllowed("GET");
  }

  @Get(":ref")
  async one(@Param("ref") ref: string): Promise<SupplierOrder> {
    const order = await this.orders.find(ref);
    if (order === undefined) {
      throw new NotFoundException({ error: { code: "NOT_FOUND" } });
    }
    return order;
  }

  @All(":ref")
  otherOnRef(): never {
    throw new MethodNotAllowed("GET");
  }
}
