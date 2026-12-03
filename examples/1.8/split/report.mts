// file: examples/1.8/split/report.mts
// Stands in for a large CSV module that few runs need.
console.log("report module loaded");

export function exportReport(orderIds: readonly string[]): string {
  return `id\n${orderIds.join("\n")}`;
}
