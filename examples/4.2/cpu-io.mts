// file: examples/4.2/cpu-io.mts (four waits against four busy loops, 100 ms each)
const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

async function spin(ms: number): Promise<void> {
  const end = performance.now() + ms;
  while (performance.now() < end) { /* busy: the thread computes */ }
}

async function timed(label: string, task: () => Promise<unknown>): Promise<void> {
  const start = performance.now();
  await task();
  console.log(`${label}: ${Math.round(performance.now() - start)} ms`);
}

await timed("4 x await sleep(100)", () =>
  Promise.all([sleep(100), sleep(100), sleep(100), sleep(100)]));
await timed("4 x async spin(100)", () =>
  Promise.all([spin(100), spin(100), spin(100), spin(100)]));
