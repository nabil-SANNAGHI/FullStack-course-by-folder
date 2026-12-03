// file: examples/1.8/namespace-call.mts
// Fix: take the named export out of the namespace object.
const { exportReport } = await import("./lazy/report.mts");

console.log(exportReport(["A-1"]));
