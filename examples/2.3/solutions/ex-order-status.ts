// file: examples/2.3/solutions/ex-order-status.ts
// A pure reducer for an order's status. No React import, so it runs anywhere.
export type Status = "pending" | "paid" | "shipped" | "cancelled";
export type OrderState = Readonly<{ id: string; status: Status }>;
export type OrderAction = { type: "paid" } | { type: "shipped" } | { type: "cancelled" };

export function orderReducer(state: OrderState, action: OrderAction): OrderState {
  switch (action.type) {
    case "paid":
      return state.status === "pending" ? { ...state, status: "paid" } : state;
    case "shipped":
      return state.status === "paid" ? { ...state, status: "shipped" } : state;
    case "cancelled":
      return state.status === "pending" || state.status === "paid"
        ? { ...state, status: "cancelled" }
        : state; // shipped or already cancelled: invalid, same object
    default: {
      const unhandled: never = action; // a missing case above is a compile error here
      throw new Error(`unknown action: ${JSON.stringify(unhandled)}`);
    }
  }
}
