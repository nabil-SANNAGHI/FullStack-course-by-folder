// file: examples/1.6/eager-pages.mts
interface Page {
  readonly rows: readonly string[];
}

const PAGE_COUNT = 4; // the supplier has 4 pages of 2 rows
let requests = 0;

async function fetchPage(index: number): Promise<Page> {
  requests += 1;
  await new Promise<void>((resolve) => setTimeout(resolve, 5)); // network latency
  return { rows: [`S-${index * 2 + 1}`, `S-${index * 2 + 2}`] };
}

// The mistake: every request starts before the first yield.
async function* eagerRows(): AsyncGenerator<string, void, undefined> {
  const pending: Promise<Page>[] = [];
  for (let i = 0; i < PAGE_COUNT; i += 1) pending.push(fetchPage(i));
  for (const page of await Promise.all(pending)) yield* page.rows;
}

// The fix: request one page per loop step, after the consumer pulls.
async function* lazyRows(): AsyncGenerator<string, void, undefined> {
  for (let i = 0; i < PAGE_COUNT; i += 1) {
    const page = await fetchPage(i);
    yield* page.rows;
  }
}

async function takeThree(rows: AsyncIterable<string>): Promise<string[]> {
  const taken: string[] = [];
  for await (const row of rows) {
    taken.push(row);
    if (taken.length === 3) break;
  }
  return taken;
}

async function main(): Promise<void> {
  console.log("eager:", await takeThree(eagerRows()), "requests:", requests);
  requests = 0;
  console.log("lazy:", await takeThree(lazyRows()), "requests:", requests);
}

main();
