// file: examples/4.11/exercises/ex-exit/exit-code.mts
// Exercise 1 (Section 4.11.2): the exit code a shell reports for a process that a
// signal ended. exitCodeFor("SIGTERM") is 128 plus the signal's number from
// os.constants.signals: 143. A name that is not a key of that table ("TERM", "sigterm",
// "SIGFOO", "toString") throws a RangeError. Today it returns 0 always. Fix it.
export function exitCodeFor(signal: string): number {
  void signal;
  return 0;
}
