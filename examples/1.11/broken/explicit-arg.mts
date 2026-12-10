// file: examples/1.11/broken/explicit-arg.mts
function first<T>(items: readonly T[]): T | undefined {
  return items[0];
}

export const wrong = first<string>([1]);
