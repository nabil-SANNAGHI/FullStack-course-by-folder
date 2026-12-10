// file: examples/1.11/broken/pair.mts
function pair<T>(left: T, right: T): [T, T] {
  return [left, right];
}

export const mixed = pair("a", 1);
