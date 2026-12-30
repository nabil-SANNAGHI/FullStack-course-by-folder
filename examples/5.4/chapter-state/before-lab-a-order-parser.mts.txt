// file: acme-orders/api-nest/src/orders/order-parser.mts
// The core's parseSupplierOrder as a provider. It has no token: the class is the
// token, so OrdersService asks for it by its constructor parameter type. Lab B's
// successor in Chapter 5.4 is a validation pipe.
import { Injectable } from "@nestjs/common";
import { parseSupplierOrder } from "acme-orders";
import type { Result, SupplierOrder, ValidationError } from "acme-orders";

@Injectable()
export class OrderParser {
  parse(raw: unknown): Result<SupplierOrder, ValidationError> {
    return parseSupplierOrder(raw);
  }
}
