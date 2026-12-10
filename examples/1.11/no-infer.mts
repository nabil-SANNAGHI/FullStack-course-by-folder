// file: examples/1.11/no-infer.mts
// reveal() does nothing at run time; tools/reveal.mts prints its argument's type.
function reveal(_value: unknown): void {}

// Both arguments mention T, so both are sources for T.
function setLoose<T extends string>(allowed: readonly T[], status: T): T {
  return allowed.includes(status) ? status : (allowed[0] ?? status);
}
// NoInfer<T>: T comes from allowed only; status is checked against it.
function setStatus<T extends string>(allowed: readonly T[], status: NoInfer<T>): T {
  return allowed.includes(status) ? status : (allowed[0] ?? status);
}

const loose = setLoose(["draft", "placed"], "shipped");
const strict = setStatus(["draft", "placed"], "placed");
reveal(loose);
reveal(strict);
console.log(loose, strict);
