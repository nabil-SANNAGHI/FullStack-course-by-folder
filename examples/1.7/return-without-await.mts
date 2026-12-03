// file: examples/1.7/return-without-await.mts
// A price lookup that fails: the promise rejects after a microtask.
async function lookUpPrice(sku: string): Promise<number> {
  await Promise.resolve();
  throw new Error(`no price for ${sku}`);
}

async function priceBroken(sku: string): Promise<number> {
  try {
    return lookUpPrice(sku); // bug: returns the pending promise and leaves the try
  } catch {
    return 0; // the fallback: never reached for a rejection
  }
}

async function priceFixed(sku: string): Promise<number> {
  try {
    return await lookUpPrice(sku); // waits here, so a rejection throws inside try
  } catch {
    return 0;
  }
}

async function main(): Promise<void> {
  for (const price of [priceBroken, priceFixed]) {
    try {
      console.log(`${price.name}: ${await price("MUG-1")}`);
    } catch (error: unknown) {
      console.log(`${price.name}: escaped ${String(error)}`);
    }
  }
}

main();
