// file: examples/1.8/broken/namespace-call.mts
// Mistake: await import() gives the namespace object, not the function.
const loadReport = await import("../lazy/report.mts");

console.log(loadReport(["A-1"]));
