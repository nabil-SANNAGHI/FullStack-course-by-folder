// file: examples/1.8/lazy/main.mts
// No static import of report.mts: it loads on the first call, not at startup.
async function exportCsv(orderIds: readonly string[]): Promise<string> {
  // await import() resolves to report.mts's namespace object (Section 1.8.2);
  // destructuring takes its named export. tsc types it from the literal specifier.
  const { exportReport } = await import("./report.mts");
  return exportReport(orderIds);
}

console.log("start");
console.log(await exportCsv(["A-1"])); // first call: loads and evaluates report.mts
console.log(await exportCsv(["A-2"])); // second call: the module map reuses it
