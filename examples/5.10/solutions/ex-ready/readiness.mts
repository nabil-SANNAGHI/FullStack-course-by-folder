// file: examples/5.10/solutions/ex-ready/readiness.mts
// Solution of examples/5.10/exercises/ex-ready/readiness.mts: one indicator from a
// snapshot, and the answer of a health check over indicators (Section 5.10.3).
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

export function indicate(key: string, snapshot: Snapshot): Indicator {
  const { state, reasons } = snapshot;
  if (reasons.length === 0) return { [key]: { state, status: "up" } };
  return { [key]: { state, reasons: [...reasons], status: "down" } };
}

export function combine(indicators: readonly Indicator[]): Answer {
  const info: Indicator = {};
  const error: Indicator = {};
  for (const indicator of indicators) {
    for (const [key, detail] of Object.entries(indicator)) {
      (detail["status"] === "up" ? info : error)[key] = detail;
    }
  }
  const down = Object.keys(error).length > 0;
  return {
    code: down ? 503 : 200,
    body: { status: down ? "error" : "ok", info, error },
  };
}
