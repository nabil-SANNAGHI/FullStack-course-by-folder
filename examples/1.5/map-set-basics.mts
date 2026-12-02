// file: examples/1.5/map-set-basics.mts
// Map<string, number>: string keys, number values (Section 1.1.1)
const stock = new Map<string, number>();
stock.set("MUG", 12).set("PEN", 40).set("CAP", 0); // set returns the map: calls chain
console.log(stock.get("PEN"), stock.get("HAT"), stock.has("CAP")); // missing: undefined
console.log(stock.delete("CAP"), stock.delete("CAP"), stock.size); // true if removed
for (const [sku, qty] of stock) console.log(`${sku}=${qty}`); // [key, value] entries

const skus = ["MUG", "PEN", "MUG", "CAP", "PEN"];
const unique = new Set(skus); // a value already present is not added again
console.log(unique, unique.has("CAP"), [...unique]); // spread works: Section 1.5.4

const drawers = { b: 1, 2: 1, a: 1, 1: 1 };
const tickets = new Map([["b", 1], ["2", 1], ["a", 1], ["1", 1]]);
console.log(Object.keys(drawers), [...tickets.keys()]);
console.log(new Map(Object.entries(drawers))); // object -> [key, value] pairs
// Object.fromEntries: [key, value] pairs (a Map is one) -> plain object
console.log(JSON.stringify(tickets), JSON.stringify(unique));
console.log(JSON.stringify(Object.fromEntries(tickets)), JSON.stringify([...unique]));
// the object inherits constructor from its prototype; the Map has only its own keys
console.log(typeof drawers.constructor, tickets.has("constructor"));
stock.clear(); // clear removes every entry
console.log(stock.size);
