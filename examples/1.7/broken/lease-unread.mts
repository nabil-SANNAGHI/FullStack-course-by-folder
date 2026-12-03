// file: examples/1.7/broken/lease-unread.mts
// Backs quiz question 8 (Section 1.7.12): an unread `await using` binding.
async function acquire(key: string): Promise<AsyncDisposable> {
  return {
    async [Symbol.asyncDispose](): Promise<void> {
      console.log(`released ${key}`);
    },
  };
}

async function withoutUnderscore(): Promise<void> {
  await using lease = await acquire("S-1"); // held, never read
  console.log("importing S-1");
}

async function withUnderscore(): Promise<void> {
  await using _lease = await acquire("S-2"); // the same, named with _
  console.log("importing S-2");
}

async function main(): Promise<void> {
  await withoutUnderscore();
  await withUnderscore();
}

main();
