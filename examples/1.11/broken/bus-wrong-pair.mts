// file: examples/1.11/broken/bus-wrong-pair.mts
type Draft = { readonly status: "draft"; readonly id: string };
type Placed = { readonly status: "placed"; readonly id: string; readonly total: number };
type Events = { "order.draft": Draft; "order.placed": Placed };

class Bus<E extends object> {
  emit<K extends keyof E>(_name: K, _payload: E[K]): void {}
}

const bus = new Bus<Events>();
const draft: Draft = { status: "draft", id: "o-1" };

export const unknownName = bus.emit("order.lost", draft);
export const wrongPair = bus.emit("order.placed", draft);
