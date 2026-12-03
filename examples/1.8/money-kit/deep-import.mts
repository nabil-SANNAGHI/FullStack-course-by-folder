// file: examples/1.8/money-kit/deep-import.mts
// A caller reaching past "exports" into a private file. The specifier is a variable
// because tsc already rejects the literal (TS2307); this shows the run-time answer.
const deepPath = "money-kit/src/internal/round.mts";

try {
  await import(deepPath);
} catch (error) {
  const code = error instanceof Error && "code" in error ? error.code : undefined;
  console.log("deep import failed:", code);
}
