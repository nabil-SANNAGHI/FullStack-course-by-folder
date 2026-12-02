// file: examples/1.6/supplier-chain.mts
interface Row {
  readonly id: string;
  readonly tenantId: string;
  readonly totalMinor: number; // integer minor units (Section 1.4.5)
}
interface Page {
  readonly rows: readonly Row[];
  readonly nextCursor: string; // where the next page starts
}
interface Progress {
  readonly cursor: string;
  readonly totalMinor: number;
}

// Promisifying: wrap the callback API setTimeout in a promise that fulfills after ms.
function wait(ms: number): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function row(id: string, totalMinor: number): Row {
  return { id, tenantId: "acme", totalMinor };
}

// A fake supplier API: every page answers 20 ms later; failOn names a failing page.
function fetchPage(cursor: string, failOn: string): Promise<Page> {
  return wait(20).then(() => {
    console.log(`  fetched page ${cursor}`);
    if (cursor === failOn) throw new Error(`supplier error on page ${cursor}`);
    if (cursor === "p1") {
      return { rows: [row("A-1", 1250), row("A-2", 800)], nextCursor: "p2" };
    }
    return { rows: [row("A-3", 400)], nextCursor: "end" };
  });
}

// One step of the chain: fetch the page at progress.cursor, pass the new progress on.
function addPage(progress: Progress, failOn: string): Promise<Progress> {
  return fetchPage(progress.cursor, failOn).then((page) => ({
    cursor: page.nextCursor,
    totalMinor: progress.totalMinor + page.rows.reduce((sum, r) => sum + r.totalMinor, 0),
  }));
}

function importTotal(failOn: string): Promise<void> {
  return Promise.resolve({ cursor: "p1", totalMinor: 0 }) // already fulfilled
    .then((progress) => addPage(progress, failOn)) // returns a promise: the chain waits
    .then((progress) => addPage(progress, failOn))
    .then((progress) => console.log(`imported ${progress.totalMinor} minor units`))
    .catch((reason: unknown) => console.log(`import stopped: ${String(reason)}`));
}

console.log("run 1: no failure");
importTotal("none")
  .then(() => console.log("run 2: page p2 fails"))
  .then(() => importTotal("p2"));
