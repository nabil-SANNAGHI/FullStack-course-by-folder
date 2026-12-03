// file: examples/1.8/hash-outside.mts
// Outside money-kit/, the nearest package.json (the repository's) has no "imports".
const specifier = "#internal/round.mts";

try {
  await import(specifier);
} catch (error) {
  const code = error instanceof Error && "code" in error ? error.code : undefined;
  console.log("outside the package:", code);
}
