// file: examples/1.11/clinic-union-name.mts
type Draft = { readonly status: "draft"; readonly id: string };
type Placed = { readonly status: "placed"; readonly id: string; readonly total: number };
type Order = Draft | Placed;

type Events = { "order.draft": Draft; "order.placed": Placed };

class Bus<E extends object> {
  readonly #log: string[] = [];
  emit<K extends keyof E>(name: K, payload: E[K]): void {
    this.#log.push(`${String(name)}: ${JSON.stringify(payload)}`);
  }
  get log(): readonly string[] {
    return this.#log;
  }
}

const bus = new Bus<Events>();
const draft: Order = { status: "draft", id: "o-1" };
const placed: Placed = { status: "placed", id: "o-2", total: 500 };

// A literal name pairs with its payload: a wrong pair would be an error.
bus.emit("order.placed", placed);

// A computed name has the union type, so K is the whole union and the payload may be
// any member of the union of payloads: the wrong pair compiles.
function announceBad(order: Order, wrong: Placed): void {
  bus.emit(`order.${order.status}`, wrong);
}
announceBad(draft, placed);

// The fix: a switch gives each emit its own literal name, so each pair is checked.
function announce(order: Order): void {
  switch (order.status) {
    case "draft":
      bus.emit("order.draft", order);
      break;
    case "placed":
      bus.emit("order.placed", order);
      break;
  }
}
announce(draft);
console.log(bus.log.join("\n"));
