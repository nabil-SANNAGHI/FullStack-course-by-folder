// file: examples/1.8/money-kit/resolve.mts
// import.meta.resolve returns the URL a specifier resolves to, without loading it.
for (const specifier of ["money-kit", "money-kit/format", "#internal/round.mts"]) {
  console.log(specifier, "->", import.meta.resolve(specifier));
}
console.log("node:test ->", import.meta.resolve("node:test"));
