// file: examples/3.9/solutions/ex-sizes.mts
// Solution of the exercise "Independent: sizes for a grid" (Section 3.9.13).
// The product grid shows `columns` images per row on screens wider than 768px and
// one image per row below that. Return the `sizes` string for such an image.
export function gridSizes(columns: number): string {
  if (columns <= 1) return "100vw";
  return `(max-width: 768px) 100vw, ${Math.floor(100 / columns)}vw`;
}
