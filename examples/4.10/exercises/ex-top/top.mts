// file: examples/4.10/exercises/ex-top/top.mts
// Exercise 2 (Section 4.10.7): the constructor rows worth reading first.
// topConstructors(summary, n) returns the first n rows by RETAINED size, largest first;
// rows with equal retained size are in name order (a before b). It returns a new array
// and leaves `summary` as it was. Today it sorts by shallow size. Fix it.
export interface Row {
  readonly name: string;
  readonly count: number;
  readonly shallow: number; // bytes of the objects themselves
  readonly retained: number; // bytes that would be freed with them
}

export function topConstructors(summary: readonly Row[], n: number): Row[] {
  return [...summary].sort((a, b) => b.shallow - a.shallow).slice(0, n);
}
