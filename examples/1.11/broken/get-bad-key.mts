// file: examples/1.11/broken/get-bad-key.mts
function get<T, K extends keyof T>(source: T, key: K): T[K] {
  return source[key];
}

const prices = { MUG: 1200, TEE: 1800 };

export const missing = get(prices, "PEN");
