// file: examples/1.11/broken/event-name.mts
type EventName = "order.draft" | "order.placed" | "order.shipped";

function announce(name: EventName): string {
  return name;
}

export const label: string = String(2);
export const sent = announce(`order.${label}`);
