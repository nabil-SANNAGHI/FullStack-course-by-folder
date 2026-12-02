// file: examples/1.2/broken/call-not-pass.mts
function onPriced(callback: (totalMinor: number) => void): void {
  callback(5999); // the receiver decides when to call, and with what
}

function logTotal(totalMinor: number): void {
  console.log("total", totalMinor);
}

try {
  onPriced(logTotal(1)); // bug: calls logTotal now and passes its result
} catch (error) {
  console.log(String(error));
}
