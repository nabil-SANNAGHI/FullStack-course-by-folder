// file: examples/5.9/solutions/ex-ready/readiness.mts
// Solution of examples/5.9/exercises/ex-ready/readiness.mts: the verdict of one ping
// against one deadline (Section 5.9.7).
export type Verdict = "up" | "down: timeout" | "down: refused";

// `ping` sends the `ping` pattern and settles with its answer. `expired` settles when
// the deadline ends: a timer in a service, a gate in the check, so no clock here.
export async function readiness(
  ping: () => Promise<unknown>,
  expired: Promise<unknown>,
): Promise<Verdict> {
  try {
    const first = await Promise.race([
      ping().then(() => "answered" as const),
      expired.then(() => "expired" as const),
    ]);
    return first === "answered" ? "up" : "down: timeout";
  } catch (error: unknown) {
    if (error instanceof Error && error.message.includes("ECONNREFUSED")) {
      return "down: refused";
    }
    throw error; // anything else is a bug: the caller sees it
  }
}
