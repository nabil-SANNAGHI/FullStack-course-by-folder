// file: examples/5.9/exercises/ex-dedupe/consumer.mts
// Exercise: an idempotent event consumer (Sections 5.9.3 and 5.8.8). Edit `consume`
// until `node examples/5.9/exercises/ex-dedupe/check-dedupe.mts` passes.
export interface EventMessage { readonly eventId: string }
export type Outcome = "handled" | "duplicate";

export function createConsumer<E extends EventMessage>(
  handle: (event: E) => Promise<void>,
  options: { readonly maxSeen: number },
): { consume: (event: E) => Promise<Outcome> } {
  // TODO: `maxSeen` must be an integer of at least 1, else a RangeError here.
  void options;
  return {
    async consume(event) {
      // TODO: an event with no string `eventId` (or an empty one) throws a RangeError
      // and is not handled. An id seen before, finished or still running, answers
      // "duplicate" and does not call `handle`. A handler that throws frees the id (a
      // redelivery runs again) and the same error is rethrown. Remember at most
      // `maxSeen` ids, the oldest forgotten first (a Set keeps insertion order).
      await handle(event);
      return "handled";
    },
  };
}
