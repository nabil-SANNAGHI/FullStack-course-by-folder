// file: examples/1.9/broken/weakmap-string-key.mts
const totals = new WeakMap<object, number>();
totals.set("A-1", 1_250); // a string cannot be held weakly
