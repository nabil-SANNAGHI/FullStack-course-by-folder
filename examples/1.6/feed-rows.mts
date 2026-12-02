// file: examples/1.6/feed-rows.mts
interface OrderRow {
  readonly id: string;
  readonly tenantId: string;
  readonly totalMinor: number; // integer minor units (Section 1.4.5)
}

// A page of rows plus the cursor (the position where the next page starts);
// undefined means there is no next page.
interface Page {
  readonly rows: readonly OrderRow[];
  readonly next: number | undefined;
}

const PAGE_SIZE = 2;
const supplierOrders: readonly OrderRow[] = Array.from({ length: 7 }, (_, i) => ({
  id: `S-${i + 1}`,
  tenantId: "acme",
  totalMinor: 1000 + i,
}));

let requests = 0; // how many pages were requested from the supplier

async function fetchPage(cursor: number): Promise<Page> {
  requests += 1;
  await new Promise<void>((resolve) => setTimeout(resolve, 5)); // network latency
  const end = cursor + PAGE_SIZE;
  return {
    rows: supplierOrders.slice(cursor, end),
    next: end < supplierOrders.length ? end : undefined,
  };
}

// The feed is injected, so a test can pass a counting fake.
async function* feedRows(
  load: (cursor: number) => Promise<Page>,
): AsyncGenerator<OrderRow, void, undefined> {
  let cursor: number | undefined = 0;
  // do ... while: runs the body once, then repeats while the test holds
  do {
    const page: Page = await load(cursor); // one page per step, only when pulled
    yield* page.rows;
    cursor = page.next;
  } while (cursor !== undefined);
}

// AsyncIterable<OrderRow>: anything for await can loop over (Section 1.5.4's
// Iterable, one level of promise added)
async function firstRows(
  source: AsyncIterable<OrderRow>,
  count: number,
): Promise<string[]> {
  const taken: string[] = [];
  for await (const row of source) {
    taken.push(row.id);
    if (taken.length === count) break; // stop pulling: no more pages are fetched
  }
  return taken;
}

async function main(): Promise<void> {
  console.log(await firstRows(feedRows(fetchPage), 3), "requests:", requests);

  requests = 0; // the eager way: collect every row, then keep three
  const all: OrderRow[] = [];
  for await (const row of feedRows(fetchPage)) all.push(row);
  console.log(all.slice(0, 3).map((row) => row.id), "requests:", requests);
}

main();
