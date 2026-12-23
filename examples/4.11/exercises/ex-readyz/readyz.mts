// file: examples/4.11/exercises/ex-readyz/readyz.mts
// Exercise 2 (Section 4.11.6): what /readyz answers. readyzBody(state, failing) gives
//   starting: 503, { status: "unavailable", reasons: ["starting"] }
//   draining: 503, { status: "unavailable", reasons: ["draining"] }, close: true
//   ready, nothing failing: 200, { status: "ok" } (no reasons key)
//   ready, some checks failing: 503, { status: "unavailable", reasons: failing }
// `failing` holds the names of the failed checks, in order; it is ignored unless the
// state is "ready", and it is never changed or returned itself. `close` is true only
// when the answer must carry Connection: close. Today it always answers 200 ok.
export type State = "starting" | "ready" | "draining";
export interface Answer {
  readonly status: number;
  readonly body: { readonly status: string; readonly reasons?: readonly string[] };
  readonly close: boolean;
}

export function readyzBody(state: State, failing: readonly string[]): Answer {
  void state;
  void failing;
  return { status: 200, body: { status: "ok" }, close: false };
}
