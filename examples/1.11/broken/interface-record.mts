// file: examples/1.11/broken/interface-record.mts
interface Events {
  "order.placed": { readonly id: string };
}
type EventsAlias = { "order.placed": { readonly id: string } };

class Bus<E extends Record<string, unknown>> {
  readonly events: E | undefined;
  constructor() {
    this.events = undefined;
  }
}

export const fine = new Bus<EventsAlias>();
export const rejected = new Bus<Events>();
