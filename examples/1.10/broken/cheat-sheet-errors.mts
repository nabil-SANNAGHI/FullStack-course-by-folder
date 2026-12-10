// file: examples/1.10/broken/cheat-sheet-errors.mts
// The five lines of examples/1.10/cheat-sheet.mts that carry a @ts-expect-error
// comment, without the comment. Compile: npx tsc -p examples/1.10/broken
type Status = "draft" | "placed" | "shipped";
type Order = { readonly id: string; status: Status; note?: string };
type Payment = { kind: "card"; last4: string } | { kind: "invoice"; days: number };
type Wide = Payment | { kind: "wire" };
type Labels = Record<Status, string>;
type OrderId = string & { readonly __brand: "OrderId" };
type TenantId = string & { readonly __brand: "TenantId" };

function assertNever(value: never): never {
  throw new Error(`unhandled: ${JSON.stringify(value)}`);
}
function describeWide(p: Wide): string {
  switch (p.kind) {
    case "card":
      return "card";
    case "invoice":
      return "invoice";
    default:
      return assertNever(p);
  }
}
function reserve(tenant: TenantId, order: OrderId): string {
  return `${tenant}/${order}`;
}
declare const o: OrderId;
declare const t: TenantId;

const fresh: Order = { id: "o-2", status: "draft", vip: true };
console.log(fresh.id, describeWide({ kind: "wire" }));
console.log(typeof ("12" as number));
const partial = { draft: "Draft" } satisfies Labels;
console.log(Object.keys(partial).length, reserve(o, t));
