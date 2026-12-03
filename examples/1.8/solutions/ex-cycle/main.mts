// file: examples/1.8/solutions/ex-cycle/main.mts
// Solution to "Challenge: a cycle of three" (Section 1.8.10): the starter's main.mts,
// unchanged; it now starts.
// Starts the way the billing job does: customers first. import() lets the catch
// print the error without a machine-specific stack trace.
try {
  const { describeCustomer } = await import("./customers.mts");
  console.log(describeCustomer("Ada"));
} catch (error) {
  console.log("startup failed:", String(error));
}
