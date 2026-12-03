// file: examples/1.8/quiz/extension-search/import-vat.mts
// ESM: the specifier is used as written; no extension is added.
const specifier = "./vat"; // a variable, so tsc does not reject it (TS2835)

try {
  await import(specifier);
} catch (error: unknown) {
  const code = error instanceof Error && "code" in error ? error.code : error;
  console.log("import failed:", code);
}
const found: { default: unknown } = await import(`${specifier}.js`);
console.log("import with .js found:", found.default);
