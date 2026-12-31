// file: acme-orders/api-nest/src/orders/orders.dto.mts
// The wire shapes of the order routes. The schemas are api-express's: framework-free,
// tested in Chapter 5.2, and imported, not copied, so that two servers cannot drift
// apart on what an order or a query is. A DTO type is what a schema outputs
// (Section 5.4.6).
import * as z from "zod";
import { listQuery, orderBody } from "../../../api-express/src/orders/schemas.mts";

// Nest only: up to 100 orders stored together or not at all (Section 5.7.12).
export const batchBody = z.object({ orders: z.array(orderBody).min(1).max(100) });

export { listQuery, orderBody };
export type OrderBodyDto = z.output<typeof orderBody>;
export type BatchBodyDto = z.output<typeof batchBody>;
export type ListQueryDto = z.output<typeof listQuery>;
