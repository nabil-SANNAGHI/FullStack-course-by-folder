// file: examples/1.6/async-generator-basics.mts
// A fake supplier: page 1 has two rows, page 2 has one.
async function fetchPage(page: number): Promise<readonly string[]> {
  console.log(`fetch page ${page}`);
  await null; // stands in for the network
  return page === 1 ? ["row 1", "row 2"] : ["row 3"];
}

// async function*: an async generator function; it may both await and yield.
// AsyncGenerator<string, void, undefined> reads like Generator (Section 1.5.5):
// yields strings, returns nothing, next() accepts no value.
async function* supplierRows(): AsyncGenerator<string, void, undefined> {
  for (let page = 1; page <= 2; page += 1) {
    const rows = await fetchPage(page); // wait for the delivery
    yield* rows; // hand out each row of the page, one per next()
  }
  console.log("no more pages");
}

async function main(): Promise<void> {
  const rows = supplierRows(); // runs none of the body yet: nothing printed
  console.log(rows, Symbol.asyncIterator in rows);
  // for await: awaits each next(); break calls return(), closing the generator
  for await (const row of rows) {
    console.log(row);
    break;
  }
  console.log("break");
}

main();
