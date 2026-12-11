// file: examples/3.6/solutions/ex-authorise.mts
export interface Session {
  user: string;
  role: "staff" | "shopper";
}

export interface Shop {
  products: string[];
  getSession(): Promise<Session | null>;
}

export type RemoveResult =
  | { status: "removed"; sku: string }
  | { status: "refused"; reason: string };

export async function removeProductAction(
  shop: Shop,
  formData: FormData,
): Promise<RemoveResult> {
  // The caller comes from the server-side session, never from the form.
  const session = await shop.getSession();
  if (session === null) return { status: "refused", reason: "Sign in first." };
  if (session.role !== "staff") {
    return { status: "refused", reason: "Only staff can remove products." };
  }
  const sku = String(formData.get("sku") ?? "");
  shop.products = shop.products.filter((product) => product !== sku);
  return { status: "removed", sku };
}
