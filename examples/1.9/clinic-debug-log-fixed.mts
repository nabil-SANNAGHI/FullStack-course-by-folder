// file: examples/1.9/clinic-debug-log-fixed.mts
// Fix: the debug log keeps only the last 100 rows (a bounded buffer).
// Run with --short for three reports and a live-row count after each;
// without it, reports are built forever, like a server's nightly batch.
import { queryObjects } from "node:v8";

class ReportRow {
  readonly tenant: string;
  readonly orderId: string;
  readonly totalMinor: number; // integer minor units (Section 1.4.5)
  constructor(tenant: string, orderId: string, totalMinor: number) {
    this.tenant = tenant;
    this.orderId = orderId;
    this.totalMinor = totalMinor;
  }
}

const debugRows: ReportRow[] = []; // at most 100 rows

function buildReport(tenant: string): number {
  let sumMinor = 0;
  for (let i = 0; i < 1_000; i += 1) {
    const row = new ReportRow(tenant, `A-${i}`, 1_250);
    debugRows.push(row);
    if (debugRows.length > 100) debugRows.shift(); // shift() removes the first element
    sumMinor += row.totalMinor;
  }
  return sumMinor;
}

const short = process.argv.includes("--short"); // the command-line arguments
for (let report = 0; !short || report < 3; report += 1) {
  buildReport(`tenant-${report % 50}`);
  if (short) {
    console.log("live ReportRow objects:", queryObjects(ReportRow, { format: "count" }));
  }
}
