// Starter for the exercise "Challenge: fair queue" (Section 1.5.9). Copy this file to
// examples/1.5/solutions/ex-round-robin.mts and extend it there.

// One queue of pending jobs per tenant (customer company), in arrival order
const queues: ReadonlyMap<string, readonly string[]> = new Map([
  ["A", ["A1", "A2", "A3", "A4"]],
  ["B", ["B1"]],
  ["C", ["C1", "C2"]],
]);

// Problem: tenant A's queue is emptied before B and C get a turn
function drain(byTenant: ReadonlyMap<string, readonly string[]>): string[] {
  const sent: string[] = [];
  for (const jobs of byTenant.values()) {
    for (const job of jobs) sent.push(job);
  }
  return sent;
}

const order = drain(queues);
console.log("first 4 sent:", order.slice(0, 4).join(" "));
console.log("all:", order.join(" "));
