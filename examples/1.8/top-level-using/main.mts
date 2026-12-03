// file: examples/1.8/top-level-using/main.mts
// Section 1.8.3's startup.mts plus an "opened" line, built with lowering/'s config.
function openLease(): AsyncDisposable {
  console.log("lease opened");
  return {
    async [Symbol.asyncDispose](): Promise<void> {
      console.log("lease released");
    },
  };
}

await using _lease = openLease(); // top level: released when the module body ends
console.log("module body runs");
