// file: examples/1.10/cheat-sheet.mts
// Chapter 1.10 on one page. Run: node examples/1.10/cheat-sheet.mts
// Node.js erases the types, so the output shows run-time facts only. Each line below
// a "@ts-expect-error" comment must fail to compile: `npm run typecheck:examples`
// checks that.
// The same errors without the comments: examples/1.10/broken/cheat-sheet-errors.mts.
type Status = "draft" | "placed" | "shipped";
type Order = { readonly id: string; status: Status; note?: string };

// 1. Annotate parameters and exports (the contract); let locals be inferred.
//    A const keeps a literal type, a let widens it, as const freezes a literal.
const fixed = "draft"; // type "draft"
let loose = "draft"; // type string
const frozen = ["draft", "placed"] as const; // type readonly ["draft", "placed"]
console.log(fixed, loose, frozen.length);

// 2. Assignability is by shape. Extra properties pass through a variable, but a
//    fresh object literal is checked for extras (a typo guard): error TS2353.
const wide: { id: string; status: Status; vip: boolean } = {
  id: "o-1",
  status: "draft",
  vip: true,
};
const viaVariable: Order = wide;
// @ts-expect-error TS2353: 'vip' does not exist in type 'Order'
const fresh: Order = { id: "o-2", status: "draft", vip: true };
console.log(Object.keys(viaVariable).join(), fresh.id);

// 3. Narrow with typeof, instanceof, in, === and Array.isArray (gives any[] from
//    unknown). Truthiness also removes 0 and "": use === undefined for "missing".
function size(x: string | number | string[] | null): number {
  if (x === null) return 0;
  if (typeof x === "string") return x.length;
  if (Array.isArray(x)) return x.length;
  return x;
}
function day(x: Date | string): string {
  return x instanceof Date ? x.toISOString().slice(0, 10) : x;
}
function status(o: Order | { id: string }): string {
  return "status" in o ? o.status : "none";
}
function present(n: number | undefined): string[] {
  return [n ? "truthy" : "falsy", n !== undefined ? "defined" : "missing"];
}
console.log(size(null), size("abc"), size(["a", "b"]), size(7));
console.log(day(new Date(0)), status(viaVariable), status({ id: "o-3" }), present(0));

// 4. Discriminate with a literal property and end the switch with assertNever. A
//    member the switch forgets makes the call fail to compile (TS2345); a value from
//    outside the union still arrives at run time, so assertNever throws.
type Payment = { kind: "card"; last4: string } | { kind: "invoice"; days: number };
function assertNever(value: never): never {
  throw new Error(`unhandled: ${JSON.stringify(value)}`);
}
function describe(p: Payment): string {
  switch (p.kind) {
    case "card":
      return `card ${p.last4}`;
    case "invoice":
      return `invoice ${p.days}d`;
    default:
      return assertNever(p);
  }
}
type Wide = Payment | { kind: "wire" };
function describeWide(p: Wide): string {
  switch (p.kind) {
    case "card":
      return "card";
    case "invoice":
      return "invoice";
    default:
      // @ts-expect-error TS2345: the wire member is left, so p is not never
      return assertNever(p);
  }
}
const card: Payment = { kind: "card", last4: "4242" };
console.log(describe(card), describeWide(card));
try {
  console.log(describe(JSON.parse('{"kind":"wire"}'))); // JSON.parse returns any
} catch (error) {
  console.log(String(error));
}

// 5. Prefer unknown to any: unknown must be narrowed before use. as and ! are
//    promises the compiler cannot check: no conversion, no run-time test.
function parseCount(text: string): number | string {
  const value: unknown = JSON.parse(text);
  return typeof value === "number" ? value : "not a number";
}
const lie = "12" as unknown as number; // allowed only through unknown
// @ts-expect-error TS2352: string and number do not overlap
console.log(typeof ("12" as number), typeof lie, parseCount("5"), parseCount('"5"'));

// 6. satisfies checks a value against a type and keeps the value's own type.
//    Record<Status, string>: one property per Status member (Section 1.11.6 builds it).
type Labels = Record<Status, string>;
const labels = { draft: "Draft", placed: "Placed", shipped: "Shipped" } satisfies Labels;
// @ts-expect-error TS1360: the shipped key is missing
const partial = { draft: "Draft" } satisfies Labels;
console.log(Object.keys(labels).length, Object.keys(partial).length);

// 7. Brand ids with a validating constructor: the brand exists only for the compiler.
type OrderId = string & { readonly __brand: "OrderId" };
type TenantId = string & { readonly __brand: "TenantId" };
function orderId(raw: string): OrderId {
  if (raw.trim() === "") throw new Error("order id must not be blank");
  return raw as OrderId;
}
function tenantId(raw: string): TenantId {
  if (raw.trim() === "") throw new Error("tenant id must not be blank");
  return raw as TenantId;
}
function reserve(tenant: TenantId, order: OrderId): string {
  return `${tenant}/${order}`;
}
const o = orderId("o-1");
const t = tenantId("t-7");
// @ts-expect-error TS2345: an OrderId is not a TenantId, so swapped ids do not compile
console.log(reserve(t, o), reserve(o, t), "__brand" in Object(o));

// 8. Overloads only when the return type depends on the argument type. The
//    implementation signature is not visible to callers.
function twice(x: string): string;
function twice(x: number): number;
function twice(x: string | number): string | number {
  return typeof x === "string" ? x + x : x * 2;
}
console.log(twice("ab"), twice(4));
