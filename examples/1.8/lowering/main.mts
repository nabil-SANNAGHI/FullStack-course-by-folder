// file: examples/1.8/lowering/main.mts
// `await using` (Section 1.7.7): the lease is released when work() ends.
function openLease(name: string): AsyncDisposable {
  console.log(`${name} opened`);
  return {
    async [Symbol.asyncDispose](): Promise<void> {
      console.log(`${name} released`);
    },
  };
}

async function work(): Promise<void> {
  await using _lease = openLease("lease");
  console.log("working while the lease is held");
}

await work();
