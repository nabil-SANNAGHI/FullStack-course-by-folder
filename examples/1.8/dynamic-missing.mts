// file: examples/1.8/dynamic-missing.mts
// A variable specifier: Node.js resolves it at run time; tsc cannot, so it types the
// result as any (a type tsc does not check; Chapter 1.10). Annotate unknown instead.
const specifier: string = "./no-such-module.mts";

try {
  const loaded: unknown = await import(specifier);
  console.log("loaded", loaded);
} catch (error) {
  // A failed load rejects the promise, so await throws here (Section 1.6.4).
  const code = error instanceof Error && "code" in error ? error.code : undefined;
  console.log("load failed:", code);
}
