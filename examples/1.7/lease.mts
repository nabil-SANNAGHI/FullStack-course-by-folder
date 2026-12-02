// file: examples/1.7/lease.mts
// A lease: proof that you hold something for now; giving it back releases it.
// Section 1.7.8 builds a real per-supplier lock on this shape.
interface Lease {
  readonly key: string;
  [Symbol.asyncDispose](): Promise<void>; // async release, awaited by `await using`
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function acquire(key: string): Promise<Lease> {
  await wait(20); // stands in for a round trip to a lock service
  console.log(`acquired ${key}`);
  return {
    key,
    async [Symbol.asyncDispose](): Promise<void> {
      await wait(20); // releasing is a network call in real systems
      console.log(`released ${key}`);
    },
  };
}

async function importSupplier(supplierId: string): Promise<number> {
  // _lease: held only for its release, never read (noUnusedLocals skips _ names)
  await using _lease = await acquire(supplierId);
  console.log(`importing ${supplierId}`);
  if (supplierId === "S-9") throw new Error(`feed ${supplierId} is down`);
  return 2; // orders saved
} // the release is awaited here, on success and on throw

async function main(): Promise<void> {
  console.log(`saved ${await importSupplier("S-1")}`);
  try {
    await importSupplier("S-9");
  } catch (error: unknown) {
    console.log(`caught ${String(error)}`);
  }
}

main();
