// file: examples/5.10/exercises/ex-ready/readiness.mts
// Exercise: a readiness indicator and the answer of a health check (Section 5.10.3).
// Edit `indicate` and `combine` until
// `node examples/5.10/exercises/ex-ready/check-ready.mts` passes.
export interface Snapshot {
  readonly state: string;
  readonly reasons: readonly string[];
}
export type Detail = Record<string, unknown>;
export type Indicator = Record<string, Detail>;
export interface Answer {
  code: 200 | 503;
  body: { status: "ok" | "error"; info: Indicator; error: Indicator };
}

// TODO: no reasons is `{ [key]: { state, status: "up" } }`; reasons make it
// `{ [key]: { state, reasons, status: "down" } }` (a copy of the reasons).
export function indicate(key: string, snapshot: Snapshot): Indicator {
  void key;
  void snapshot;
  return {};
}

// TODO: every indicator whose status is "up" goes in `info`, every other in `error`.
// One down indicator makes the body status "error" and the code 503; none, "ok" and 200.
export function combine(indicators: readonly Indicator[]): Answer {
  void indicators;
  return { code: 200, body: { status: "ok", info: {}, error: {} } };
}
