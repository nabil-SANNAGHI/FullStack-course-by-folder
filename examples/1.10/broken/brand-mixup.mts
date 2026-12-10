// file: examples/1.10/broken/brand-mixup.mts
type TenantId = string & { readonly __brand: "TenantId" };
type OrderId = string & { readonly __brand: "OrderId" };

function reserveStock(tenant: TenantId, order: OrderId): string {
  return `${tenant}/${order}`;
}

const tenant = "t-7" as TenantId;
const order = "o-1" as OrderId;
console.log(reserveStock(order, tenant));
console.log(reserveStock("t-7", "o-1"));
