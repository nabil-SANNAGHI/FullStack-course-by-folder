// file: examples/1.7/clinic-early-release.mts
// A lease that prints when it is acquired and released (the shape of Section 1.7.7).
interface Lease {
  [Symbol.asyncDispose](): Promise<void>;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function acquire(label: string): Lease {
  console.log(`${label}: acquired`);
  return {
    async [Symbol.asyncDispose](): Promise<void> {
      console.log(`${label}: released`);
    },
  };
}

async function saveOrders(label: string): Promise<number> {
  await wait(20); // the saves; the lease must be held until they finish
  console.log(`${label}: work done`);
  return 2;
}

// broken: the block ends when the promise is returned, so the lease is released first
async function importNoAwait(): Promise<number> {
  await using _lease = acquire("no await");
  return saveOrders("no await");
}

// fix: return await keeps the function (and the block) open until the saves settle
async function importWithAwait(): Promise<number> {
  await using _lease = acquire("await");
  return await saveOrders("await");
}

async function main(): Promise<void> {
  await importNoAwait();
  await importWithAwait();
}

main();
