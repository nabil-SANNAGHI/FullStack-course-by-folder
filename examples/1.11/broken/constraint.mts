// file: examples/1.11/broken/constraint.mts
function longest<T extends { length: number }>(left: T, right: T): T {
  return left.length >= right.length ? left : right;
}

export const inferred = longest(1, 2);
export const explicit = longest<number>(1, 2);
