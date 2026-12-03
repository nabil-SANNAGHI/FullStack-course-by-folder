// file: examples/1.9/generations.mts
// Run with --trace-gc: V8 prints one line per collection, with times and sizes that
// vary, so the book keeps only the collectors' names.
// A pricing loop: one short-lived line object per iteration. Every hundredth line
// is kept with its price history (as an audit sample would be), so a few objects
// live long and take real space.
interface PricedLine {
  readonly sku: string;
  readonly totalMinor: number; // integer minor units (Section 1.4.5)
}

interface AuditSample {
  readonly line: PricedLine;
  readonly priceHistory: number[];
}

const samples: AuditSample[] = [];
let checksum = 0;

for (let i = 0; i < 200_000; i += 1) {
  const line: PricedLine = { sku: `SKU-${i % 50}`, totalMinor: i };
  checksum += line.totalMinor; // the line is unreachable after this iteration
  if (i % 100 === 0) {
    samples.push({ line, priceHistory: new Array(1_000).fill(line.totalMinor) });
  }
}

console.log("kept", samples.length, "samples; checksum", checksum);
