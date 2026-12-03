// file: examples/1.7/broken/catch-annotated.mts
function readQuantity(text: string): number {
  try {
    return JSON.parse(text);
  } catch (error: Error) {
    // an annotation other than unknown (or any) is not allowed
    console.log(error.message);
    return 0;
  }
}

console.log(readQuantity("{"));
