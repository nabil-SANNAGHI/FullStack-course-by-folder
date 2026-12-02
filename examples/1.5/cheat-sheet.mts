// file: examples/1.5/cheat-sheet.mts
// Chapter 1.5 on one page. Run: node examples/1.5/cheat-sheet.mts
// Helpers are copied from earlier files, not imported.

interface Order {
  readonly id: string;
  readonly tenantId: string;
  readonly totalMinor: number; // integer cents (Section 1.4.5)
}
const orders: readonly Order[] = [
  { id: "B-2", tenantId: "acme", totalMinor: 25000 },
  { id: "A-1", tenantId: "bolt", totalMinor: 100000 },
  { id: "C-3", tenantId: "acme", totalMinor: 25000 },
];

// 1. Copy with toSorted, toReversed, toSpliced and with; they return a new array.
//    sort, reverse, splice and index assignment mutate: use them only on arrays
//    you own, because every holder of the reference sees the change.
const totals = [7500, 100000, 25000];
const copy = totals.toReversed().with(0, 1);
console.log("copy:", totals, copy, totals.toSpliced(1, 1));

// 2. Always pass a comparator for numbers (the default compares text) and
//    localeCompare for text. Sorts are stable: equal keys keep their order.
console.log("default:", totals.toSorted());
console.log("numbers:", totals.toSorted((a, b) => a - b));
const byTotal = orders.toSorted((a, b) => a.totalMinor - b.totalMinor);
console.log("stable:", byTotal.map((order) => order.id).join(" "));
const byId = orders.toSorted((a, b) => a.id.localeCompare(b.id));
console.log("text:", byId.map((order) => order.id).join(" "));

// 3. Map for dynamic keys (counts, lookups by id), Set for membership.
//    Keys match by SameValueZero (NaN finds NaN); objects match by identity.
const counts = new Map<string, number>();
for (const sku of ["MUG", "constructor", "MUG"]) {
  counts.set(sku, (counts.get(sku) ?? 0) + 1); // ?? 0: first sighting
}
const key = { id: "C-1" };
const tiers = new Map([[key, "gold"]]);
console.log("map:", counts, new Set([NaN]).has(NaN));
console.log("identity:", tiers.get(key), tiers.get({ id: "C-1" }));

// 4. Set methods (ES2025) take a set-like argument (size, has, keys): a Set or a
//    Map (its keys), not an array. Convert an array with new Set(array) first.
const stocked = new Set(["MUG", "PEN", "CAP"]);
const sold = ["PEN"];
console.log("set:", stocked.difference(new Set(sold)), stocked.intersection(counts));

// 5. Map.groupBy keeps key types and returns a Map; Object.groupBy makes a
//    null-prototype object with string keys.
const byTenant = Map.groupBy(orders, (order) => order.tenantId);
// ?. gives undefined instead of throwing when a group is missing
console.log("groupBy:", [...byTenant.keys()], byTenant.get("acme")?.length);
console.log(Object.groupBy(totals, (total) => (total > 10000 ? "big" : "small")));

// 6. An iterable gives a fresh iterator on each loop; an iterator is one-shot.
const skus = stocked.values(); // an iterator
console.log("one-shot:", [...stocked], [...stocked], [...skus], [...skus]);

// 7. A generator body runs only when a consumer pulls, so check arguments in a
//    plain function that then returns the generator (copied from Section 1.5.5).
function* pageStarts(size: number): Generator<number, void, undefined> {
  for (let start = 0; start < 6; start += size) yield start;
}
function pagesChecked(size: number): Generator<number, void, undefined> {
  if (!Number.isSafeInteger(size) || size < 1) {
    throw new RangeError(`bad size ${size}`); // error classes: Chapter 1.7
  }
  return pageStarts(size);
}
try {
  pagesChecked(0);
} catch (error) {
  console.log("at the call:", String(error));
}
console.log("pages:", [...pagesChecked(2)]);

// 8. Helpers are lazy: nothing runs until a terminal method (toArray, forEach,
//    reduce) or a loop pulls. Put take before consuming anything infinite.
function* naturals(): Generator<number, void, undefined> {
  for (let n = 0; ; n++) yield n; // infinite; safe because each value is pulled
}
let pulled = 0;
const evens = naturals()
  .map((n) => {
    pulled += 1;
    return n * 2;
  })
  .take(3);
console.log("before a terminal:", pulled);
console.log("after toArray:", evens.toArray(), pulled);
