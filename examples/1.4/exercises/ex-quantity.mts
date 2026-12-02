// Starter for the exercise "Guided: bulk-order link" (Section 1.4.10). Copy this file
// to examples/1.4/solutions/ex-quantity.mts and fix it there.
const BONUS = 1; // every bulk order gets one free mug

// Bug: trims the text but never converts or checks it
function parseQuantity(text: string): string {
  return text.trim();
}

// The query strings of three links from a partner's site
for (const query of ["qty=2", "qty=2.5", "qty="]) {
  const params = new URLSearchParams(query);
  const quantity = parseQuantity(params.get("qty") ?? "");
  console.log(`${query.padEnd(8)} ordering ${quantity + BONUS} mugs`);
}
