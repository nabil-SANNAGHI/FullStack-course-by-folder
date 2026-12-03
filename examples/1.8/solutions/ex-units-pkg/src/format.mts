// file: examples/1.8/solutions/ex-units-pkg/src/format.mts
// The subpath entry point, "units-kit/format" (exports "./format").
export function formatGrams(grams: number): string {
  return grams >= 1000 ? `${grams / 1000} kg` : `${grams} g`;
}
