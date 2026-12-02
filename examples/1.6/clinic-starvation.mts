// file: examples/1.6/clinic-starvation.mts
interface Cache {
  ready: boolean;
}

// The cache fills in a timer callback, a task (Section 1.6.2).
function cacheFilledByTimer(): Cache {
  const cache: Cache = { ready: false };
  setTimeout(() => {
    cache.ready = true;
  }, 0);
  return cache;
}

async function isReady(cache: Cache): Promise<boolean> {
  return cache.ready; // async but never waits: each await on it is one microtask
}

// broken: retries without ever letting a task run
async function waitFor(cache: Cache, maxTries: number): Promise<string> {
  for (let tries = 1; tries <= maxTries; tries += 1) {
    if (await isReady(cache)) return `ready after ${tries} tries`;
  }
  return `gave up after ${maxTries} tries`;
}

// fix: wait for a zero-delay timer between tries, so tasks queued earlier run first
async function waitForFixed(cache: Cache, maxTries: number): Promise<string> {
  for (let tries = 1; tries <= maxTries; tries += 1) {
    if (await isReady(cache)) return `ready after ${tries} tries`;
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
  }
  return `gave up after ${maxTries} tries`;
}

async function main(): Promise<void> {
  console.log("broken:", await waitFor(cacheFilledByTimer(), 1000));
  console.log("fixed:", await waitForFixed(cacheFilledByTimer(), 1000));
}

main();
