// file: examples/5.9/exercises/ex-ready/readiness.mts
// Exercise: a readiness verdict (Section 5.9.7). Edit `readiness` until
// `node examples/5.9/exercises/ex-ready/check-ready.mts` passes.
export type Verdict = "up" | "down: timeout" | "down: refused";

// `ping` sends the `ping` pattern and settles with its answer. `expired` settles when
// the deadline ends: a timer in a service, a gate in the check, so no clock here.
export async function readiness(
  ping: () => Promise<unknown>,
  expired: Promise<unknown>,
): Promise<Verdict> {
  // TODO: call `ping` once and race it against `expired`. An answer is "up"; the
  // deadline first is "down: timeout"; a rejection whose message holds ECONNREFUSED
  // is "down: refused". Any other rejection is a bug: rethrow it unchanged. A ping
  // that rejects after the deadline must not be an unhandled rejection.
  void ping;
  void expired;
  return "up";
}
