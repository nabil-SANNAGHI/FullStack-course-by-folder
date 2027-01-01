// file: examples/5.2/exercises/lab.mts
// The Lab A and Lab B pieces the six exercises use, in one place, so each exercise
// imports short names (Sections 5.2.11, 5.2.12). Nothing here is new: every line
// re-exports a file of acme-orders, and the last two come from its tests.
export { errorHandler } from
  "../../../acme-orders/api-express/src/errors/error-handler.mts";
export { notFound } from
  "../../../acme-orders/api-express/src/middleware/not-found.mts";
export { requestContext } from
  "../../../acme-orders/api-express/src/middleware/request-context.mts";
export { createOrdersController } from
  "../../../acme-orders/api-express/src/orders/controller.mts";
export { ordersRouter } from
  "../../../acme-orders/api-express/src/orders/router.mts";
export { listQuery, orderBody } from
  "../../../acme-orders/api-express/src/orders/schemas.mts";
export { createOrderService } from
  "../../../acme-orders/api-express/src/orders/service.mts";
export type { OrderService } from
  "../../../acme-orders/api-express/src/orders/service.mts";
export { RequestValidationError, validate } from
  "../../../acme-orders/api-express/src/validation/validate.mts";
export type { Schemas, Where } from
  "../../../acme-orders/api-express/src/validation/validate.mts";
export { silentLogger } from "../../../acme-orders/server/src/log/logger.mts";
export type { Logger } from "../../../acme-orders/server/src/log/logger.mts";
export type { SupplierOrder } from "../../../acme-orders/src/index.mts";
export { createFakeRepository } from
  "../../../acme-orders/api-express/test/fake-repository.mts";
export { logRows, nextSpy, stubReq } from
  "../../../acme-orders/api-express/test/stubs.mts";
