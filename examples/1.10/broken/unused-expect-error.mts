// file: examples/1.10/broken/unused-expect-error.mts
type OrderId = string & { readonly __brand: "OrderId" };

function show(order: OrderId): string {
  return order;
}

// @ts-expect-error this call is fine, so the comment is unused
console.log(show("o-1" as OrderId));
