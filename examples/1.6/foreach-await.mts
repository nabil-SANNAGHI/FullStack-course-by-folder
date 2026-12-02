// file: examples/1.6/foreach-await.mts
function wait(ms: number): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

async function save(id: string, saved: string[]): Promise<void> {
  await wait(20); // simulated store latency
  saved.push(id);
}

const ids = ["A-1", "A-2", "B-1", "B-2"];

async function broken(): Promise<void> {
  const saved: string[] = [];
  // forEach calls the async callback and throws away the promise it returns
  ids.forEach(async (id) => {
    await save(id, saved);
  });
  console.log("after forEach:", saved.length);
}

async function fixed(): Promise<void> {
  const saved: string[] = [];
  for (const id of ids) {
    await save(id, saved); // the loop waits for each save before the next one
  }
  console.log("after for...of:", saved);
}

async function main(): Promise<void> {
  await broken();
  await fixed();
}

main();
