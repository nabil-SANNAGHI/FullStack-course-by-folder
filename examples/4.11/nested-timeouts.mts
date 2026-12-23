// file: examples/4.11/nested-timeouts.mts
// Usage: node nested-timeouts.mts <terminationGracePeriodSeconds> <preStopSeconds>
// Checks grace > preStop + shutdown timeout + margin, and shutdown timeout - readiness
// wait > the longest request promised. The readiness wait (READINESS_GRACE_MS) is the
// first step inside the shutdown timeout (Section 4.11.11): not added to the grace
// side, but it leaves the drain only the rest of the timeout.
const [graceArg = "", preStopArg = ""] = process.argv.slice(2);
const graceMs = Number(graceArg) * 1000;
const preStopMs = Number(preStopArg) * 1000;
const shutdownMs = 10_000; // SHUTDOWN_TIMEOUT_MS, the planned default
const readinessMs = 5_000; // READINESS_GRACE_MS, the planned default
const longestRequestMs = 4_000; // an assumed promise, not a measurement
const marginMs = 5_000;
const need = preStopMs + shutdownMs + marginMs;
console.log(`grace ${graceMs} ms, need more than ${need} ms:`,
  graceMs > need ? "ok" : "KILL LANDS MID-DRAIN");
const drainMs = shutdownMs - readinessMs;
console.log(`drain ${drainMs} ms, longest request ${longestRequestMs} ms:`,
  drainMs > longestRequestMs ? "ok" : "CUTS A REQUEST");
