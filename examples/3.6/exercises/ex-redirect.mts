// file: examples/3.6/exercises/ex-redirect.mts
// Starter for the exercise "Challenge: the swallowed redirect" (Section 3.6.13).
export interface OrderStore {
  orders: string[];
  failNext: boolean;
}

export type PlaceResult = { status: "error"; message: string };

// `redirect` stands for `redirect` from "next/navigation". Like the real one it never
// returns: it throws, and the framework catches that throw (Section 3.6.9).
export type Redirect = (url: string) => never;

// Bug: redirect() runs inside the try, so the catch swallows it.
export function createPlaceAction(store: OrderStore, redirect: Redirect) {
  return async function placeAction(): Promise<PlaceResult> {
    try {
      if (store.failNext) throw new Error("database down");
      store.orders.push(`o-${store.orders.length + 1}`);
      redirect("/orders/done");
    } catch {
      return { status: "error", message: "Could not place the order." };
    }
  };
}
