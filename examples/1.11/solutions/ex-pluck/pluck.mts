// file: examples/1.11/solutions/ex-pluck/pluck.mts
export function pluck<T, K extends keyof T>(rows: readonly T[], key: K): T[K][] {
  return rows.map((row) => row[key]);
}
