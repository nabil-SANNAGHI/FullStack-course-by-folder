// file: examples/1.5/object-keys.mts
interface OrderRef {
  readonly id: string;
}

const order: OrderRef = { id: "A-1" };
const tagsBroken = new Map<OrderRef, string>([[order, "vip"]]); // keyed by the object
const reloaded: OrderRef = JSON.parse(JSON.stringify(order)); // same data, new object
console.log(tagsBroken.get(order), tagsBroken.get(reloaded));
console.log(order === reloaded, new Set([{ id: "A-1" }, { id: "A-1" }]).size);

const tags = new Map<string, string>([[order.id, "vip"]]); // fix: keyed by the id
console.log(tags.get(order.id), tags.get(reloaded.id));
