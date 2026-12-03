// file: examples/1.9/quiz/q1-reachability.mts
import { collect } from "../gc-helper.mts";

interface Order {
  readonly id: string;
  partner: Order | null;
}

const probes = new Map<string, WeakRef<Order>>();
function track(order: Order): Order {
  probes.set(order.id, new WeakRef(order)); // watches without keeping alive
  return order;
}

let current: Order | null = track({ id: "dropped", partner: null });
console.log("working on", current.id);
current = null;

function makeLabel(): () => string {
  const order = track({ id: "captured", partner: null });
  return () => `label for ${order.id}`;
}
const label = makeLabel();

function splitShipment(): void {
  const first = track({ id: "cycle-1", partner: null });
  const second = track({ id: "cycle-2", partner: first });
  first.partner = second;
}
splitShipment();

await collect();
for (const [id, probe] of probes) {
  console.log(`${id} collected:`, probe.deref() === undefined);
}
console.log(label());
