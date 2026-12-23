// file: examples/4.10/solutions/ex-top/top.mts
// Solution of exercise 2 (Section 4.10.7): retained size, then name.
export interface Row {
  readonly name: string;
  readonly count: number;
  readonly shallow: number; // bytes of the objects themselves
  readonly retained: number; // bytes that would be freed with them
}

export function topConstructors(summary: readonly Row[], n: number): Row[] {
  const byName = (a: Row, b: Row): number =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
  return [...summary].sort((a, b) => b.retained - a.retained || byName(a, b)).slice(0, n);
}
