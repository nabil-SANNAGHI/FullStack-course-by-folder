// file: examples/1.7/quiz/q4-cause.mts
class ImportFailed extends Error {
  name = "ImportFailed";
}

function parsePrice(text: string): number {
  const price = Number(text);
  if (Number.isNaN(price)) throw new RangeError(`not a number: "${text}"`);
  return price;
}

function parseRow(row: string): number {
  try {
    return parsePrice(row.split(",")[1] ?? "");
  } catch (error: unknown) {
    throw new Error(`row "${row}" is invalid`, { cause: error });
  }
}

function importRows(rows: readonly string[]): number {
  try {
    return rows.map(parseRow).length;
  } catch (error: unknown) {
    throw new ImportFailed("import stopped", { cause: error });
  }
}

try {
  importRows(["MUG-1,4.50", "CUP-2,abc"]);
} catch (error: unknown) {
  // Walk the chain: print each error, then move to its cause.
  let current: unknown = error;
  let depth = 0;
  while (current instanceof Error) {
    console.log(`${"  ".repeat(depth)}${String(current)}`);
    current = current.cause;
    depth += 1;
  }
}

const plain = new Error("no options");
console.log("cause" in plain, plain.cause);
