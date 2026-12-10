// file: examples/1.11/broken/deep.mts
type Count<N extends number, A extends unknown[] = []> = A["length"] extends N
  ? A["length"]
  : Count<N, [...A, unknown]>;

export const steps: Count<1000> = 1000;
