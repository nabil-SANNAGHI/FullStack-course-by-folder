// file: examples/1.10/solutions/ex-refund-state.mts
export type Order =
  | { status: "draft"; lines: number }
  | { status: "placed"; lines: number }
  | { status: "shipped"; lines: number; tracking: string }
  | { status: "cancelled"; reason: string }
  | { status: "refunded"; amountMinor: number };

export type Event =
  | { type: "place" }
  | { type: "ship"; tracking: string }
  | { type: "cancel" }
  | { type: "refund"; amountMinor: number };
export type Outcome = { ok: true; order: Order } | { ok: false; error: string };

function assertNever(value: never): never {
  throw new Error(`unhandled: ${JSON.stringify(value)}`);
}

export function transition(order: Order, event: Event): Outcome {
  switch (order.status) {
    case "draft":
      if (event.type === "place") {
        return { ok: true, order: { ...order, status: "placed" } };
      }
      if (event.type === "cancel") {
        return { ok: true, order: { status: "cancelled", reason: "by customer" } };
      }
      return { ok: false, error: `a draft cannot ${event.type}` };
    case "placed":
      if (event.type === "ship") {
        const { tracking } = event;
        return { ok: true, order: { ...order, status: "shipped", tracking } };
      }
      return { ok: false, error: `a placed order cannot ${event.type}` };
    case "shipped":
      if (event.type === "refund") {
        const { amountMinor } = event;
        return { ok: true, order: { status: "refunded", amountMinor } };
      }
      return { ok: false, error: `a shipped order cannot ${event.type}` };
    case "cancelled":
    case "refunded":
      return { ok: false, error: `a ${order.status} order is final` };
    default:
      return assertNever(order);
  }
}

export function describeState(order: Order): string {
  switch (order.status) {
    case "draft":
      return `draft with ${order.lines} lines`;
    case "placed":
      return `placed with ${order.lines} lines`;
    case "shipped":
      return `shipped, tracking ${order.tracking}`;
    case "cancelled":
      return `cancelled: ${order.reason}`;
    case "refunded":
      return `refunded ${order.amountMinor}`;
    default:
      return assertNever(order);
  }
}
