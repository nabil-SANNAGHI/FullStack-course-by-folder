// file: examples/1.7/solutions/ex-report-sources.mts
// Solution to "Independent: report sources" (Section 1.7.10). This module prints
// nothing.

export interface Source extends Disposable {
  readonly name: string;
}

export type Open = (name: string) => Source;

// Opens every source; the returned stack owns them all and closes them in reverse.
export function openReportSources(names: readonly string[], open: Open): DisposableStack {
  using stack = new DisposableStack(); // if an open throws, the block disposes it
  for (const name of names) stack.use(open(name));
  return stack.move(); // success: hand the sources to a new stack, the caller's
}
