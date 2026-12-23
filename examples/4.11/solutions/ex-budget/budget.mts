// file: examples/4.11/solutions/ex-budget/budget.mts
// Solution of exercise 3 (Section 4.11.10): the largest whole number of milliseconds
// strictly below what is left of the grace period.
const MARGIN_MS = 5_000;
const MAX_MS = 600_000;

export function budget(
  graceSeconds: number,
  preStopSeconds: number,
  readinessMs: number,
): number {
  for (const value of [graceSeconds, preStopSeconds, readinessMs]) {
    if (!Number.isFinite(value) || value < 0) throw new RangeError("bad input");
  }
  const graceMs = Math.round(graceSeconds * 1_000);
  const preStopMs = Math.round(preStopSeconds * 1_000);
  const room = Math.ceil(graceMs - preStopMs - readinessMs - MARGIN_MS) - 1;
  if (room < 1) throw new RangeError("the grace period is too short");
  return Math.min(room, MAX_MS);
}
