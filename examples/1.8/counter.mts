// file: examples/1.8/counter.mts
// Module state for the live-binding demo. This module prints nothing.
export let count = 0; // a named export; only this module can assign it

export function increment(): void {
  count += 1;
}

export function reset(): void {
  count = 0; // the exporter may assign its own binding
}
