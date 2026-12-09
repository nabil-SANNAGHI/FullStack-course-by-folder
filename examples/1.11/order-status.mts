// file: examples/1.11/order-status.mts
// A copy of the types of acme-orders/src/orders/order-state.mts (examples do not
// import project code); the lab (Section 1.11.9) changes the project itself.
function revealType<T>(): void {}

type OrderId = string & { readonly __brand: "OrderId" };

type OrderState =
  | { readonly status: "draft"; readonly id: OrderId }
  | { readonly status: "placed"; readonly id: OrderId }
  | { readonly status: "shipped"; readonly id: OrderId; readonly trackingNumber: string }
  | { readonly status: "cancelled"; readonly id: OrderId; readonly reason: string };

// No second, hand-written union: it can no longer drift from OrderState.
type OrderStatus = OrderState["status"];

// The code list is data, so a program can loop over it; the type follows.
const ERROR_CODES = [
  "INVALID_INPUT",
  "SUPPLIER_UNAVAILABLE",
  "SAVE_FAILED",
  "IMPORT_STOPPED",
] as const;
type ErrorCode = (typeof ERROR_CODES)[number];

revealType<OrderStatus>();
revealType<ErrorCode>();
const first: ErrorCode = ERROR_CODES[0];
console.log(ERROR_CODES.length, first);
