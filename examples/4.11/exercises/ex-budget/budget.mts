// file: examples/4.11/exercises/ex-budget/budget.mts
// Exercise 3 (Section 4.11.10): the nested timeouts. budget(graceSeconds,
// preStopSeconds) is the largest whole SHUTDOWN_TIMEOUT_MS (milliseconds) for which the
// grace period still exceeds preStop + SHUTDOWN_TIMEOUT_MS + a 5 000 ms margin (greater,
// not equal). The readiness wait is spent inside the shutdown timeout (Section 4.11.11),
// so it is not subtracted. Seconds become whole milliseconds first.
// The result is at most 600 000, the largest value shutdown-config.mts accepts. It
// throws a RangeError when no value of at least 1 fits, or when an input is negative
// or not a finite number. Today it returns 0.
export function budget(graceSeconds: number, preStopSeconds: number): number {
  void graceSeconds;
  void preStopSeconds;
  return 0;
}
