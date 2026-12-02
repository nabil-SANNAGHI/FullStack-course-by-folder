// file: examples/1.6/broken/missing-await.mts
async function isOpen(): Promise<boolean> {
  return false;
}
async function countRows(): Promise<number> {
  return 2;
}

async function report(): Promise<void> {
  if (isOpen()) console.log("open"); // await missing: tests the promise object
  const rows: number = countRows(); // await missing: a promise, not a number
  console.log(rows);
}

function legacy(): void {
  const rows = await countRows(); // await outside an async function
  console.log(rows);
}

report();
legacy();
