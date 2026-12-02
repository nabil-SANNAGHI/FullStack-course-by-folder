// file: examples/1.6/race-timeout.mts
// Promise<never>: never is the type with no values, so this promise can only reject
// (Chapter 1.10).
function timeout(ms: number): Promise<never> {
  // _resolve: unused (the leading _ says so); only reject is ever called
  return new Promise<never>((_resolve, reject) => {
    setTimeout(() => reject(new Error(`timed out after ${ms} ms`)), ms);
  });
}

async function fetchSlowRates(): Promise<string> {
  await new Promise<void>((resolve) => setTimeout(resolve, 60)); // a slow supplier
  console.log("slow fetch still finished"); // nothing stopped it
  return "rates";
}

async function main(): Promise<void> {
  try {
    console.log("race:", await Promise.race([fetchSlowRates(), timeout(20)]));
  } catch (error: unknown) {
    console.log("race:", String(error)); // the timeout settled first
  }
}

main();
