// file: examples/1.2/solutions/ex-bind-this.mts
export interface Rate {
  readonly rateBps: number; // basis points: 2000 bps is 20%
}

export type RateFn = (this: Rate, ...amountsMinor: number[]) => number;

// Like fn.bind(thisArg, ...preset), built on apply. The wrapper is an arrow, so a
// later call(), apply() or bind() on it cannot change the `this` that fn receives.
export function bindThis(
  fn: RateFn,
  thisArg: Rate,
  ...preset: number[]
): (...amountsMinor: number[]) => number {
  return (...amountsMinor) => fn.apply(thisArg, [...preset, ...amountsMinor]);
}
