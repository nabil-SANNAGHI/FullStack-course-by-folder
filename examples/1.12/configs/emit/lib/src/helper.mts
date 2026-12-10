// file: examples/1.12/configs/emit/lib/src/helper.mts
export type Box<T> = { value: T };

export function double(n: number): number {
  return n * 2;
}
