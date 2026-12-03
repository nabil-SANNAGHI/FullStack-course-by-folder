// file: examples/1.8/cjs/settings.mts
// A library module that waits at load time: top-level await (Section 1.8.3).
await new Promise((resolve) => setTimeout(resolve, 20)); // stands in for a file read

export const currency = "EUR";
