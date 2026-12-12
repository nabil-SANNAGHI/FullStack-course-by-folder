// file: examples/3.9/solutions/ex-jsonld.mts
// Solution of the exercise "Challenge: a name that ends the script" (Section 3.9.13).
// The string goes between <script type="application/ld+json"> and </script>.
export function jsonLdString(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
