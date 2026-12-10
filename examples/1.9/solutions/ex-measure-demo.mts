// file: examples/1.9/solutions/ex-measure-demo.mts
// Compares a deep copy (structuredClone, Section 1.3.6) with a shallow spread.
// Prints a boolean; add --times to see the medians, which vary by machine and run.
import { measure, sinkValue } from "./ex-measure.mts";

interface DemoLine {
  readonly sku: string;
  readonly quantity: number;
}
interface DemoOrder {
  readonly id: string;
  readonly customer: { readonly name: string; readonly address: { city: string } };
  readonly lines: readonly DemoLine[];
}

const lines: DemoLine[] = [];
for (let i = 0; i < 20; i += 1) lines.push({ sku: `SKU-${i}`, quantity: i + 1 });
const order: DemoOrder = {
  id: "A-1001",
  customer: { name: "Ada", address: { city: "Berlin" } },
  lines,
};

// One copy is too short to time, so each sample copies 100 times.
function copies(copy: () => DemoOrder): () => number {
  return () => {
    let count = 0;
    for (let i = 0; i < 100; i += 1) count += copy().lines.length;
    return count;
  };
}

const options = { warmup: 50, samples: 101 };
const deep = measure(copies(() => structuredClone(order)), options);
const shallow = measure(copies(() => ({ ...order })), options);
console.log("structuredClone at least 10x slower:", deep.median >= 10 * shallow.median);
if (process.argv.includes("--times")) {
  console.log("structuredClone:", deep);
  console.log("spread:", shallow);
  console.log("ratio:", deep.median / shallow.median, "sink:", sinkValue());
}
