// file: examples/1.8/variable-import/main.mts
// The specifier is known only at run time. process.argv holds the command line
// (node, the script, then the arguments), so [2] is the first argument.
const specifier = process.argv[2] ?? "./report.mts";

try {
  await import(specifier);
} catch (error) {
  const code = error instanceof Error && "code" in error ? error.code : undefined;
  console.log("import failed:", code);
}
