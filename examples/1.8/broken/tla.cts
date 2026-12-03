// file: examples/1.8/broken/tla.cts
// A .cts file is always CommonJS, the older module system (Section 1.8.5).
await new Promise((resolve) => setTimeout(resolve, 30));

console.log("never printed");
