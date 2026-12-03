// file: examples/1.8/startup.mts
// A script (an entry module), so a module-scoped resource is acceptable here.
// AsyncDisposable: built-in type with a [Symbol.asyncDispose] method (Section 1.7.7)
function openLease(): AsyncDisposable {
  return {
    async [Symbol.asyncDispose](): Promise<void> {
      console.log("released at module end");
    },
  };
}

await using _lease = openLease(); // top level: released when the module body ends
console.log("module body runs");
