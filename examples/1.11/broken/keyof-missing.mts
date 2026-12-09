// file: examples/1.11/broken/keyof-missing.mts
export function get<T, K>(source: T, key: K): T[K] {
  return source[key];
}
