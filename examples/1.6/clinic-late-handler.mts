// file: examples/1.6/clinic-late-handler.mts
// broken: the first version of the lab's mapWithLimit (Section 1.6.8, Step 4), copied
// here for string items. Each task's then has a success callback only.
async function mapWithLimit(
  source: AsyncIterable<string>,
  limit: number,
  worker: (item: string) => Promise<string>,
): Promise<string[]> {
  const results: string[] = [];
  const inFlight = new Set<Promise<void>>();
  let index = 0;
  for await (const item of source) {
    const position = index;
    index += 1;
    // no second callback: if the worker rejects, task rejects, and no handler exists
    // until a Promise.race or Promise.all below reaches the set
    const task: Promise<void> = worker(item).then((result) => {
      results[position] = result;
      inFlight.delete(task);
    });
    inFlight.add(task);
    if (inFlight.size >= limit) await Promise.race(inFlight);
  }
  await Promise.all(inFlight);
  return results;
}

function wait(ms: number): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

// A feed with one row per page; each page takes 20 ms.
async function* rows(): AsyncGenerator<string, void, undefined> {
  for (const ref of ["A-1001", "A-1002", "A-1003"]) {
    await wait(20);
    yield ref;
  }
}

async function save(ref: string): Promise<string> {
  await wait(5);
  if (ref === "A-1001") throw new Error("store down"); // fails before page 2 arrives
  return ref;
}

async function main(): Promise<void> {
  try {
    const saved = await mapWithLimit(rows(), 3, save);
    console.log("imported:", saved.join(", "));
  } catch (error) {
    console.log("import failed:", String(error)); // never runs: the process exits first
  }
}

main();
