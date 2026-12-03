// file: examples/1.8/solutions/ex-discount-async.mts
// The same export behind a top-level await: require() can no longer load it.
await new Promise((resolve) => setTimeout(resolve, 20));

export function applyDiscount(cents: number, percent: number): number {
  return cents - Math.round((cents * percent) / 100);
}

export { applyDiscount as "module.exports" };
