// file: examples/4.11/solutions/ex-readyz/readyz.mts
// Solution of exercise 2 (Section 4.11.6): the state decides; the checks only matter
// when the service is ready.
export type State = "starting" | "ready" | "draining";
export interface Answer {
  readonly status: number;
  readonly body: { readonly status: string; readonly reasons?: readonly string[] };
  readonly close: boolean;
}

export function readyzBody(state: State, failing: readonly string[]): Answer {
  if (state !== "ready") {
    const body = { status: "unavailable", reasons: [state] };
    return { status: 503, body, close: state === "draining" };
  }
  if (failing.length === 0) return { status: 200, body: { status: "ok" }, close: false };
  return {
    status: 503,
    body: { status: "unavailable", reasons: [...failing] },
    close: false,
  };
}
