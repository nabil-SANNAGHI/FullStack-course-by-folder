// file: examples/5.9/solutions/ex-dedupe/consumer.mts
// Solution of examples/5.9/exercises/ex-dedupe/consumer.mts: an idempotent event
// consumer (Sections 5.9.3 and 5.8.8).
export interface EventMessage { readonly eventId: string }
export type Outcome = "handled" | "duplicate";

export function createConsumer<E extends EventMessage>(
  handle: (event: E) => Promise<void>,
  options: { readonly maxSeen: number },
): { consume: (event: E) => Promise<Outcome> } {
  const { maxSeen } = options;
  if (!Number.isSafeInteger(maxSeen) || maxSeen < 1) {
    throw new RangeError(`maxSeen must be an integer of at least 1, got ${maxSeen}`);
  }
  // Insertion order is the order of arrival: the first id in the set is the oldest.
  const seen = new Set<string>();
  return {
    async consume(event) {
      const id: unknown = event.eventId;
      if (typeof id !== "string" || id === "") {
        throw new RangeError("the event has no eventId");
      }
      if (seen.has(id)) return "duplicate"; // done, or running right now
      seen.add(id);
      if (seen.size > maxSeen) seen.delete(seen.values().next().value as string);
      try {
        await handle(event);
      } catch (error: unknown) {
        seen.delete(id); // a failed event may be delivered again
        throw error;
      }
      return "handled";
    },
  };
}
