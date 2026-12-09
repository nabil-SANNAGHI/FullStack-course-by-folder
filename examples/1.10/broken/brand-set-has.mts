// file: examples/1.10/broken/brand-set-has.mts
type OrderId = string & { readonly __brand: "OrderId" };

const seen = new Set<OrderId>();
seen.add("o-1" as OrderId);
console.log(seen.has("o-1"));
