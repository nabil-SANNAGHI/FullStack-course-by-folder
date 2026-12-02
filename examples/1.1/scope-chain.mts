// file: examples/1.1/scope-chain.mts
const tenantId = "acme-demo"; // module scope
const currency = "EUR"; // module scope

function report(lineCount: number): void {
  const label = "order"; // function scope of report
  if (lineCount > 0) {
    const currency = "USD"; // block scope: shadows the module-level currency
    const describe = (): string =>
      `${tenantId} ${label} with ${lineCount} lines in ${currency}`;
    console.log("inner:", describe());
  }
  console.log("function:", label, currency); // the block's currency is gone here
}

report(2);
console.log("module:", tenantId, currency, "console" in globalThis);
