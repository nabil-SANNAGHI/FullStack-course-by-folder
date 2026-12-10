// file: examples/1.10/quiz/broken/q7-brand.mts
type TenantId = string & { readonly __brand: "TenantId" };
type OrderId = string & { readonly __brand: "OrderId" };

function tenantId(raw: string): TenantId {
  return raw as TenantId;
}

function orderId(raw: string): OrderId {
  return raw as OrderId;
}

function reserve(tenant: TenantId, order: OrderId): string {
  return `${tenant}/${order}`;
}

const tenant = tenantId("t-1");
const order = orderId("o-9");
console.log(reserve(order, tenant));
