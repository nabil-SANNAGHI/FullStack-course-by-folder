// file: examples/1.6/stock-lookups.mts
interface Line {
  readonly sku: string;
  readonly latencyMs: number; // how long the fake stock service takes for this SKU
  readonly stock: number; // what the service answers
}
const lines: readonly Line[] = [
  { sku: "MUG", latencyMs: 30, stock: 4 },
  { sku: "PEN", latencyMs: 10, stock: 9 },
  { sku: "CAP", latencyMs: 20, stock: 2 },
];

let inFlight = 0; // lookups started and not yet finished
let peak = 0; // the largest inFlight seen

async function lookupStock(line: Line): Promise<number> {
  inFlight += 1;
  peak = Math.max(peak, inFlight);
  console.log(`  start ${line.sku}`);
  await new Promise<void>((resolve) => setTimeout(resolve, line.latencyMs));
  console.log(`  end ${line.sku}`);
  inFlight -= 1;
  return line.stock;
}

async function sequential(): Promise<number[]> {
  const counts: number[] = [];
  for (const line of lines) {
    counts.push(await lookupStock(line)); // the next lookup starts after this one ends
  }
  return counts;
}

async function parallel(): Promise<number[]> {
  const pending = lines.map((line) => lookupStock(line)); // all three start now
  return Promise.all(pending); // then wait for all; values come in input order
}

async function main(): Promise<void> {
  console.log("sequential:");
  const first = await sequential();
  console.log("sequential peak:", peak, first);
  peak = 0;
  console.log("parallel:");
  const second = await parallel();
  console.log("parallel peak:", peak, second);
}

main();
