// file: examples/1.10/brand.mts
type TenantId = string & { readonly __brand: "TenantId" };
type OrderId = string & { readonly __brand: "OrderId" };

// The only places that use `as`: each checks the text first (validation: Section 1.12.8).
function tenantId(raw: string): TenantId {
  if (raw.trim() === "") throw new Error("tenant id must not be blank");
  return raw as TenantId;
}

function orderId(raw: string): OrderId {
  if (raw.trim() === "") throw new Error("order id must not be blank");
  return raw as OrderId;
}

function reserveStock(tenant: TenantId, order: OrderId): string {
  return `${tenant}/${order}`;
}

const tenant = tenantId("t-7");
const order = orderId("o-1");
console.log(reserveStock(tenant, order));

// @ts-expect-error swapped arguments: an OrderId is not a TenantId
console.log(reserveStock(order, tenant));

const plain: string = order; // a brand is still a string, so this is allowed
console.log(typeof order, JSON.stringify({ order }), "__brand" in Object(order));
console.log(plain.length);
