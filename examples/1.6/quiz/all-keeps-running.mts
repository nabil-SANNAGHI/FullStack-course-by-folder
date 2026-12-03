// file: examples/1.6/quiz/all-keeps-running.mts
// Backs the answer to quiz question 3 (Section 1.6.14); not shown in Section 1.6.12.
function wait(ms: number): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

async function save(id: string, ms: number, fails: boolean): Promise<string> {
  await wait(ms); // simulated store latency
  if (fails) throw new Error(`save failed for ${id}`);
  console.log(`saved ${id}`); // runs even after Promise.all has rejected
  return id;
}

async function main(): Promise<void> {
  try {
    await Promise.all([save("A-1", 20, true), save("A-2", 60, false)]);
  } catch (error: unknown) {
    console.log("all rejected:", String(error));
  }
  console.log("main continues");
}

main();
