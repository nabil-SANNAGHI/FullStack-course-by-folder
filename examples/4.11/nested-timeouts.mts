// file: examples/4.11/nested-timeouts.mts
// Usage: node nested-timeouts.mts <terminationGracePeriodSeconds> <preStopSeconds>
// Checks grace > preStop + readiness grace + shutdown timeout + margin, and
// shutdown timeout > the longest request promised.
const [graceArg = "", preStopArg = ""] = process.argv.slice(2);
const graceMs = Number(graceArg) * 1000;
const preStopMs = Number(preStopArg) * 1000;
const shutdownMs = 10_000; // SHUTDOWN_TIMEOUT_MS, the planned default
const readinessMs = 5_000; // READINESS_GRACE_MS, the Kubernetes-style value
const longestRequestMs = 8_000; // an assumed promise, not a measurement
const marginMs = 5_000;
const need = preStopMs + readinessMs + shutdownMs + marginMs;
console.log(`grace ${graceMs} ms, need more than ${need} ms:`,
  graceMs > need ? "ok" : "KILL LANDS MID-DRAIN");
console.log(`shutdown ${shutdownMs} ms, longest request ${longestRequestMs} ms:`,
  shutdownMs > longestRequestMs ? "ok" : "CUTS A REQUEST");
