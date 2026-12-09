// Starter for Exercise 2 (Section 1.10.11): a four-state order lifecycle in which
// every switch ends with a never check (Section 1.10.5).
type Order =
  | { status: "draft"; lines: number }
  | { status: "placed"; lines: number }
  | { status: "shipped"; lines: number; tracking: string }
  | { status: "cancelled"; reason: string };

type Event = { type: "place" } | { type: "ship"; tracking: string } | { type: "cancel" };
type Outcome = { ok: true; order: Order } | { ok: false; error: string };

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
      return { ok: false, error: "a draft cannot ship" };
    case "placed":
      if (event.type === "ship") {
        const { tracking } = event;
        return { ok: true, order: { ...order, status: "shipped", tracking } };
      }
      return { ok: false, error: `a placed order cannot ${event.type}` };
    case "shipped":
    case "cancelled":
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
    default:
      return assertNever(order);
  }
}

const first = transition({ status: "draft", lines: 2 }, { type: "place" });
console.log(first.ok ? describeState(first.order) : first.error);
const shipped: Order = { status: "shipped", lines: 2, tracking: "T1" };
const second = transition(shipped, { type: "cancel" });
console.log(second.ok ? describeState(second.order) : second.error);
