// file: examples/4.2/per-iteration.mts (does an await per iteration free the loop?)
const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

async function crunch(awaitEach: boolean): Promise<void> {
  const end = performance.now() + 200;
  while (performance.now() < end) {
    for (let i = 0; i < 1000; i++) { /* a little work */ }
    if (awaitEach) await Promise.resolve();
  }
}

for (const awaitEach of [false, true]) {
  let ticks = 0;
  const timer = setInterval(() => { ticks++; }, 10);
  await crunch(awaitEach);
  clearInterval(timer);
  console.log(`await per iteration: ${awaitEach}, timer ticks during 200 ms: ${ticks}`);
  await sleep(30);
}
