// file: acme-orders/src/orders/order-state.mts
// The order lifecycle as data (Section 1.10.5): a union of states discriminated by
// `status`, a union of events discriminated by `type`, and one function, transition,
// that says what each event does to each state. Concrete types until Chapter 1.11.
import { ValidationError } from "#lib/errors.mts";
import type { OrderId } from "../domain/ids.mts";

export type OrderState =
  | { readonly status: "draft"; readonly id: OrderId }
  | { readonly status: "placed"; readonly id: OrderId }
  | {
      readonly status: "shipped";
      readonly id: OrderId;
      readonly trackingNumber: string;
    }
  | { readonly status: "cancelled"; readonly id: OrderId; readonly reason: string };

export type OrderEvent =
  | { readonly type: "place" }
  | { readonly type: "ship"; readonly trackingNumber: string }
  | { readonly type: "cancel"; readonly reason: string };

// The Result of Section 1.7.4, discriminated on `ok`.
export type Transition =
  | { readonly ok: true; readonly state: OrderState }
  | { readonly ok: false; readonly error: ValidationError };

// If a case is missing, `value` is not `never` and the call does not compile.
function assertNever(value: never): never {
  throw new Error(`unhandled value: ${JSON.stringify(value)}`);
}

function accept(state: OrderState): Transition {
  return { ok: true, state };
}

// The message keeps the form of Section 1.3.8: "cannot place: order A-1002 is placed".
function refuse(action: string, state: OrderState): Transition {
  const message = `cannot ${action}: order ${state.id} is ${state.status}`;
  return { ok: false, error: new ValidationError(message) };
}

export function transition(state: OrderState, event: OrderEvent): Transition {
  switch (event.type) {
    case "place":
      if (state.status !== "draft") return refuse("place", state);
      return accept({ status: "placed", id: state.id });
    case "ship":
      if (state.status !== "placed") return refuse("ship", state);
      return accept({
        status: "shipped",
        id: state.id,
        trackingNumber: event.trackingNumber,
      });
    case "cancel":
      // Idempotent (Section 1.2.5): cancelling a cancelled order changes nothing.
      if (state.status === "cancelled") return accept(state);
      if (state.status === "shipped") return refuse("cancel", state);
      return accept({ status: "cancelled", id: state.id, reason: event.reason });
    default:
      return assertNever(event);
  }
}

export function describeState(state: OrderState): string {
  switch (state.status) {
    case "draft":
      return `order ${state.id} is a draft`;
    case "placed":
      return `order ${state.id} is placed`;
    case "shipped":
      return `order ${state.id} is shipped: ${state.trackingNumber}`;
    case "cancelled":
      return `order ${state.id} is cancelled: ${state.reason}`;
    default:
      return assertNever(state);
  }
}
