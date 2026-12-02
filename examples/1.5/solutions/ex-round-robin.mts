// file: examples/1.5/solutions/ex-round-robin.mts
// Solution to "Challenge: fair queue" (Section 1.5.9), from the starter
// examples/1.5/exercises/ex-round-robin.mts. This module only exports; the demo is in
// ex-round-robin-demo.mts.

// One job per tenant per round, made only when a consumer pulls (Section 1.5.5)
export function* roundRobin(
  queues: ReadonlyMap<string, readonly string[]>,
): Generator<string, void, undefined> {
  const lists = [...queues.values()];
  const rounds = Math.max(0, ...lists.map((jobs) => jobs.length)); // longest queue
  for (let round = 0; round < rounds; round += 1) {
    for (const jobs of lists) {
      const job = jobs[round];
      if (job !== undefined) yield job; // a shorter queue has run out
    }
  }
}
