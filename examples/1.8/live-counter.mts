// file: examples/1.8/live-counter.mts
// This module prints nothing.
let count = 0;

export function increment(): void {
  count += 1;
}

export { count as default }; // exports the binding itself under the name default
