// The lab's union (Section 1.10.9 builds it in acme-orders): a transition returns a
// Result-shaped value (Section 1.7.4), and every state is handled or compilation fails.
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

function transition(order: Order, event: Event): Outcome {
  switch (order.status) {
    case "draft":
      if (event.type === "place") return { ok: true, order: { ...order, status: "placed" } };
      if (event.type === "cancel") {
        return { ok: true, order: { status: "cancelled", reason: "by customer" } };
      }
      return { ok: false, error: "a draft cannot ship" };
    case "placed":
      if (event.type === "ship") {
        return { ok: true, order: { ...order, status: "shipped", tracking: event.tracking } };
      }
      return { ok: false, error: `a placed order cannot ${event.type}` };
    case "shipped":
    case "cancelled":
      return { ok: false, error: `a ${order.status} order is final` };
    default:
      return assertNever(order);
  }
}

let order: Order = { status: "draft", lines: 2 };
const script: Event[] = [
  { type: "ship", tracking: "T1" },
  { type: "place" },
  { type: "ship", tracking: "T1" },
  { type: "cancel" },
];
for (const event of script) {
  const result = transition(order, event);
  if (result.ok) order = result.order;
  console.log(event.type, result.ok ? order.status : result.error);
}
