// file: examples/3.6/solutions/ex-redirect.mts
export interface OrderStore {
  orders: string[];
  failNext: boolean;
}

export type PlaceResult = { status: "error"; message: string };

export type Redirect = (url: string) => never;

export function createPlaceAction(store: OrderStore, redirect: Redirect) {
  return async function placeAction(): Promise<PlaceResult> {
    try {
      if (store.failNext) throw new Error("database down");
      store.orders.push(`o-${store.orders.length + 1}`);
    } catch {
      return { status: "error", message: "Could not place the order." };
    }
    // Outside the try: nothing here can swallow the redirect.
    redirect("/orders/done");
  };
}
