// file: examples/1.11/broken/cheat-sheet-errors.mts
// The four lines of examples/1.11/cheat-sheet.mts that carry "@ts-expect-error", here
// without the comments, so tsc prints their errors.
function pair<T>(left: T, right: T): [T, T] {
  return [left, right];
}
export const mixed = pair("a", 1);

function setStatus<T extends string>(allowed: readonly T[], status: NoInfer<T>): T {
  return allowed.includes(status) ? status : (allowed[0] ?? status);
}
export const refused = setStatus(["draft", "placed"], "shipped");

class EventBus<Events extends object> {
  readonly #handlers: { [K in keyof Events]?: ((payload: Events[K]) => void)[] } = {};
  emit<K extends keyof Events>(name: K, payload: Events[K]): number {
    const handlers = this.#handlers[name] ?? [];
    for (const handler of handlers) handler(payload);
    return handlers.length;
  }
}
const bus = new EventBus<{ "order.placed": { id: string }; "order.shipped": string }>();
bus.emit("order.shiped", "A-1");

type Count<N extends number, A extends unknown[] = []> = A["length"] extends N
  ? A["length"]
  : Count<N, [...A, unknown]>;
export type TooDeep = Count<1000>;
