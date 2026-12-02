// file: examples/1.6/lost-update.mts
const stock = new Map<string, number>([["MUG", 5]]);

async function audit(): Promise<void> {
  await null; // stands in for writing an audit record over the network
}

// Read, await, then write: the other call runs during the await.
async function reserve(sku: string, qty: number): Promise<void> {
  const current = stock.get(sku) ?? 0; // read
  console.log(`reserve read ${current}`);
  await audit(); // the second reserve reads the same 5 here
  stock.set(sku, current - qty); // write, computed from a value that is now stale
}

// Fixed: the read and the write sit in one stretch, with no await between them.
async function reserveFixed(sku: string, qty: number): Promise<void> {
  await audit();
  const current = stock.get(sku) ?? 0;
  stock.set(sku, current - qty);
}

async function main(): Promise<void> {
  await Promise.all([reserve("MUG", 1), reserve("MUG", 1)]);
  console.log("after two reserves:", stock.get("MUG"));

  stock.set("MUG", 5);
  await Promise.all([reserveFixed("MUG", 1), reserveFixed("MUG", 1)]);
  console.log("fixed:", stock.get("MUG"));
}

main();
