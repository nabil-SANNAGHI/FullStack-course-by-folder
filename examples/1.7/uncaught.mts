// file: examples/1.7/uncaught.mts
function parseQuantity(text: string): number {
  const quantity = Number(text);
  if (!Number.isInteger(quantity) || quantity < 1) {
    // throw stops parseQuantity here; the lines below it do not run
    throw new RangeError(`quantity must be a whole number above 0: "${text}"`);
  }
  return quantity;
}

function importLine(text: string): void {
  console.log(`importing ${text}`);
  const quantity = parseQuantity(text); // a throw inside unwinds through here too
  console.log(`quantity ${quantity}`); // skipped when parseQuantity throws
}

importLine("3");
importLine("2.5"); // no catch on the stack: an uncaught exception ends the script
console.log("never printed");
