// file: examples/1.9/cycle-collected.mts
import { collect } from "./gc-helper.mts";

interface Order {
  readonly id: string;
  partner: Order | null; // the other half of a split shipment
}

const probes: WeakRef<Order>[] = [];

function splitShipment(): Order {
  const first: Order = { id: "A-1", partner: null };
  const second: Order = { id: "A-2", partner: first };
  first.partner = second; // a cycle: each order refers to the other
  probes.push(new WeakRef(first), new WeakRef(second));
  return first; // second stays reachable only through first
}

let held: Order | null = splitShipment();
console.log("held:", held.id, "and", held.partner?.id);

await collect();
console.log("cycle collected while held:", probes.every((p) => p.deref() === undefined));

held = null; // the cycle still refers to itself, but no root leads to it
await collect();
console.log("cycle collected after drop:", probes.every((p) => p.deref() === undefined));
