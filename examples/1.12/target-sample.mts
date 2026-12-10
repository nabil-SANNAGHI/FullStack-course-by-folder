// file: examples/1.12/target-sample.mts
// Section 1.12.3: input for the target capture; it is compiled, not run.
export function pageSize(requested?: number): number {
  return requested ?? 20;
}
