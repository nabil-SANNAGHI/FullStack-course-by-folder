// file: examples/1.11/broken/unconstrained.mts
export function size<T>(value: T): number {
  return value.length;
}

export function label<T>(_value: T): T {
  return "label";
}
