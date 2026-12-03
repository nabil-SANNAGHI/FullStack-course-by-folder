// file: examples/1.8/broken/export-assign.cts
// Mistake: TypeScript's own CommonJS export syntax; it is not erasable.
const vatBps = 2100;

export = vatBps;
