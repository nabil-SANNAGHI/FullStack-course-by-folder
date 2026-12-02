// file: examples/1.7/lost-cause.mts
// Like Section 1.4.8's parseMoney: "12.50" gives 1250, anything else a RangeError.
function parsePrice(text: string): number {
  const match = /^(\d+)\.(\d{2})$/.exec(text);
  if (match === null) throw new RangeError(`not a decimal amount: "${text}"`);
  const [, whole = "", cents = ""] = match;
  return Number(whole + cents);
}

function importBroken(price: string): number {
  try {
    return parsePrice(price);
  } catch (error: unknown) {
    throw new Error("import failed"); // bug: the caught error is dropped here
  }
}

function importFixed(price: string): number {
  try {
    return parsePrice(price);
  } catch (error: unknown) {
    throw new Error("import failed", { cause: error }); // keeps the original
  }
}

for (const run of [importBroken, importFixed]) {
  try {
    run("12,50");
  } catch (error: unknown) {
    if (!(error instanceof Error)) throw error;
    const root = error.cause instanceof Error ? ` <- ${String(error.cause)}` : "";
    console.log(`${run.name}: ${String(error)}${root}`);
    console.log(`  cause: ${String(error.cause)}`);
  }
}
