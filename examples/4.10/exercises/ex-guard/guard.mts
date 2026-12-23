// file: examples/4.10/exercises/ex-guard/guard.mts
// Exercise 4 (Section 4.10.8): a leak guard for a test.
// leakGuard(makeWork, { calls, maxLive, cls }) calls makeWork() once, calls the work
// function it returns `calls` times with i = 0, 1, 2, ..., then counts the live
// instances of `cls` with v8.queryObjects (the count format; it collects first) and
// returns { live, ok } where ok is `live <= maxLive`. Today it returns a fixed answer.
export interface GuardOptions {
  readonly calls: number;
  readonly maxLive: number;
  readonly cls: new (...args: never[]) => object;
}

export function leakGuard(
  makeWork: () => (i: number) => void,
  options: GuardOptions,
): { live: number; ok: boolean } {
  void makeWork;
  void options;
  return { live: 0, ok: true };
}
