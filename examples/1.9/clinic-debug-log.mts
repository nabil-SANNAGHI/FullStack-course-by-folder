// file: examples/1.9/clinic-debug-log.mts
// Mistake: every report row is also pushed into a module-level array "for debugging".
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

const debugRows: ReportRow[] = []; // a module binding: a root, never emptied

function buildReport(tenant: string): number {
  let sumMinor = 0;
  for (let i = 0; i < 1_000; i += 1) {
    const row = new ReportRow(tenant, `A-${i}`, 1_250);
    debugRows.push(row); // the leak: the row outlives its report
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
