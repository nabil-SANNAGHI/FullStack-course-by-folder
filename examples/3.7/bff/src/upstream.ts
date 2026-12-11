// file: examples/3.7/bff/src/upstream.ts
// Two stand-ins for services the browser must never call: each needs a secret key.
const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

function check(key: string | undefined): void {
  if (key === undefined || key !== process.env.UPSTREAM_KEY) {
    throw new Error("upstream refused the key");
  }
}

export async function fetchPrices(key: string | undefined) {
  check(key);
  await sleep(100);
  return { "tea-01": 450, "cup-02": 1200 } as Record<string, number>;
}

export async function fetchStock(key: string | undefined) {
  check(key);
  await sleep(100);
  return { "tea-01": 12, "cup-02": 0 } as Record<string, number>;
}
