// file: examples/1.1/checkout-config.mts
function validateCheckout(lineCount: number): string {
  // Reads maxLines, which is declared further down the file.
  return lineCount <= maxLines ? "ok" : `too many lines (max ${maxLines})`;
}

try {
  console.log("early:", validateCheckout(3)); // runs before maxLines is initialized
} catch (error) {
  console.log("early:", String(error));
}

const maxLines = 50;

console.log("later:", validateCheckout(3)); // runs after the declaration ran
console.log("later:", validateCheckout(60));
