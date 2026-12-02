// Starter for the exercise "Challenge: reserve stock" (Section 1.6.10). Copy this file
// to examples/1.6/solutions/ex-reserve-stock.mts and fix it there.

type Audit = (line: string) => Promise<void>; // writes one audit record

class Inventory {
  readonly #stock: Map<string, number>;
  readonly #audit: Audit;

  constructor(stock: Iterable<[string, number]>, audit: Audit) {
    this.#stock = new Map(stock);
    this.#audit = audit;
  }

  stockOf(sku: string): number {
    return this.#stock.get(sku) ?? 0;
  }

  // Bug: read, await, write (Section 1.6.7). A second call reads the same stock
  // during the await, and audit records finish in whatever order they finish.
  async reserve(sku: string, qty: number, who: string): Promise<void> {
    const current = this.stockOf(sku); // read
    if (current < qty) throw new RangeError(`not enough ${sku} for ${who}`);
    await this.#audit(`${who} reserves ${qty} ${sku}`);
    this.#stock.set(sku, current - qty); // write, from a value that may be stale
  }
}

const auditLog: string[] = [];
const latency = new Map<string, number>([
  ["Ann", 40], // Ann's audit write is slow, Ben's is fast
  ["Ben", 10],
]);

// A simulated audit store: the delay depends on who is reserving.
function writeAudit(line: string): Promise<void> {
  const who = line.split(" ")[0] ?? "";
  return new Promise<void>((resolve) => {
    setTimeout(() => {
      auditLog.push(line);
      resolve();
    }, latency.get(who) ?? 0);
  });
}

async function main(): Promise<void> {
  const inventory = new Inventory([["MUG", 5]], writeAudit);
  await Promise.all([
    inventory.reserve("MUG", 1, "Ann"),
    inventory.reserve("MUG", 1, "Ben"),
  ]);
  console.log("stock:", inventory.stockOf("MUG"));
  console.log("audit:", auditLog.join(" | "));
}

main();
