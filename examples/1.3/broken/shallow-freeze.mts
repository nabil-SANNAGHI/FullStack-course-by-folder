// file: examples/1.3/broken/shallow-freeze.mts
const defaults = Object.freeze({ currency: "EUR", shipping: { feeMinor: 495 } });

function applyPromotion(): void {
  try {
    defaults.currency = "USD"; // tsc error, and a TypeError at run time
  } catch (error) {
    console.log(String(error));
  }
  defaults.shipping.feeMinor = 0; // no tsc error, no run-time error
}

applyPromotion(); // one tenant's promotion
console.log(defaults.shipping, Object.isFrozen(defaults.shipping));
