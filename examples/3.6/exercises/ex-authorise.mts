// file: examples/3.6/exercises/ex-authorise.mts
// Starter for the exercise "Guided: authorise the removal" (Section 3.6.13).
export interface Session {
  user: string;
  role: "staff" | "shopper";
}

// `getSession` stands for reading the session cookie on the server (Section 3.6.7);
// the test passes a fake because a real cookie needs a request.
export interface Shop {
  products: string[];
  getSession(): Promise<Session | null>;
}

export type RemoveResult =
  | { status: "removed"; sku: string }
  | { status: "refused"; reason: string };

// Bug: trusts a `role` field that the browser posts.
export async function removeProductAction(
  shop: Shop,
  formData: FormData,
): Promise<RemoveResult> {
  if (formData.get("role") !== "staff") {
    return { status: "refused", reason: "Only staff can remove products." };
  }
  const sku = String(formData.get("sku") ?? "");
  shop.products = shop.products.filter((product) => product !== sku);
  return { status: "removed", sku };
}
