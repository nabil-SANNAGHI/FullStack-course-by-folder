// file: examples/1.7/broken/catch-unknown.mts
function readQuantity(text: string): number {
  try {
    return JSON.parse(text);
  } catch (error) {
    console.log(error.message); // error is unknown: anything can be thrown
    return 0;
  }
}

console.log(readQuantity("{"));
