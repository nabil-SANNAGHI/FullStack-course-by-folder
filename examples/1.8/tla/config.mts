// file: examples/1.8/tla/config.mts
// Simulates reading settings that take 30 ms to arrive.
console.log("config: start");

// Top-level await: the module's evaluation pauses here until the promise settles
await new Promise((resolve) => setTimeout(resolve, 30));

export const taxRateBps = 2000; // 20% in basis points (hundredths of a percent)
console.log("config: ready");
