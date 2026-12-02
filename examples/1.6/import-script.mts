// file: examples/1.6/import-script.mts
interface Row {
  readonly id: string;
  readonly tenantId: string;
  readonly totalMinor: number; // integer minor units (Section 1.4.5)
}
interface Page {
  readonly rows: readonly Row[];
  readonly nextCursor: string; // where the next page starts; "end" after the last
}

function wait(ms: number): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function row(id: string, totalMinor: number): Row {
  return { id, tenantId: "acme", totalMinor };
}

// The fake supplier API of Section 1.6.3, written as an async function.
async function fetchPage(cursor: string, failOn: string): Promise<Page> {
  await wait(20);
  console.log(`  fetched page ${cursor}`);
  if (cursor === failOn) throw new Error(`supplier error on page ${cursor}`);
  if (cursor === "p1") {
    return { rows: [row("A-1", 1250), row("A-2", 800)], nextCursor: "p2" };
  }
  if (cursor === "p2") return { rows: [row("A-3", 400)], nextCursor: "p3" };
  return { rows: [], nextCursor: "end" }; // p3 is empty
}

async function importAll(failOn: string): Promise<number> {
  let cursor = "p1";
  let totalMinor = 0;
  while (cursor !== "end") {
    const page = await fetchPage(cursor, failOn); // a rejection throws here
    if (page.rows.length === 0) return totalMinor; // early return: nothing left
    for (const r of page.rows) totalMinor += r.totalMinor;
    cursor = page.nextCursor;
  }
  return totalMinor;
}

async function main(): Promise<void> {
  console.log("run 1: no failure");
  console.log(`imported ${await importAll("none")} minor units`);
  console.log("run 2: page p2 fails");
  try {
    await importAll("p2");
  } catch (error: unknown) {
    console.log(`import stopped: ${String(error)}`);
  }
}

main(); // if main rejects, Node.js reports it and exits with code 1
