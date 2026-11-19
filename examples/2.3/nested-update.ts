// file: examples/2.3/nested-update.ts
type Line = Readonly<{ sku: string; qty: number }>;
type Order = Readonly<{
  id: string;
  shipTo: Readonly<{ name: string; address: Readonly<{ city: string; zip: string }> }>;
  lines: readonly Line[];
}>;

const order: Order = {
  id: "A-1001",
  shipTo: { name: "Ada", address: { city: "Paris", zip: "75001" } },
  lines: [
    { sku: "mug", qty: 1 },
    { sku: "lamp", qty: 2 },
  ],
};

// Objects: copy every object on the path order -> shipTo -> address.
const moved: Order = {
  ...order,
  shipTo: { ...order.shipTo, address: { ...order.shipTo.address, city: "Lyon" } },
};
console.log("old city:", order.shipTo.address.city);
console.log("new city:", moved.shipTo.address.city);
console.log("new order object?   ", moved !== order);
console.log("new shipTo object?  ", moved.shipTo !== order.shipTo);
console.log("lines array shared? ", moved.lines === order.lines);

// Arrays: non-mutating methods return a new array and reuse unchanged items.
const bumped = order.lines.map((l) => (l.sku === "mug" ? { ...l, qty: l.qty + 1 } : l));
console.log("map:      ", JSON.stringify(bumped));
console.log("lamp line shared?", bumped[1] === order.lines[1]);
const removed = order.lines.filter((l) => l.sku !== "mug");
console.log("filter:   ", JSON.stringify(removed));
const replaced = order.lines.with(0, { sku: "mug", qty: 5 });
console.log("with:     ", JSON.stringify(replaced));
const sorted = order.lines.toSorted((a, b) => b.qty - a.qty);
console.log("toSorted: ", JSON.stringify(sorted));
console.log("original: ", JSON.stringify(order.lines));
