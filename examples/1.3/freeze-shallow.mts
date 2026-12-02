// file: examples/1.3/freeze-shallow.mts
const settings = { currency: "EUR", shipping: { feeMinor: 495 } };
Object.freeze(settings); // freezes settings itself and returns the same object

try {
  settings.currency = "USD"; // modules are strict code, so this write throws
} catch (error) {
  console.log(String(error));
}
settings.shipping.feeMinor = 0; // the nested object is not frozen
console.log(settings.currency, settings.shipping.feeMinor);
console.log(Object.isFrozen(settings), Object.isFrozen(settings.shipping));
