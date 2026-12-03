// file: examples/1.8/lazy/report.mts
// Stands in for a large CSV module: its body logs when it is evaluated.
console.log("report module loaded");

export function exportReport(orderIds: readonly string[]): string {
  return `id\n${orderIds.join("\n")}`; // one CSV column (Section 1.8.8 does it fully)
}
