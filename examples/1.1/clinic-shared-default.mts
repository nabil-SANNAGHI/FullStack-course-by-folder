// file: examples/1.1/clinic-shared-default.mts
// Retry settings for outgoing calls. Checkout asks for one extra retry.
interface RetryOptions {
  retries: number;
  readonly delayMs: number;
}

interface RetryOverrides {
  readonly retries?: number;
  readonly delayMs?: number;
}

const DEFAULTS: RetryOptions = { retries: 3, delayMs: 100 };

function brokenCheckoutRetries(options: RetryOptions = DEFAULTS): number {
  options.retries++; // mutates whatever object the caller passed, or DEFAULTS
  return options.retries;
}

function fixedCheckoutRetries(overrides: RetryOverrides = {}): number {
  const options = { ...DEFAULTS, ...overrides }; // a new object on every call
  options.retries++;
  return options.retries;
}

console.log("broken:", brokenCheckoutRetries(), brokenCheckoutRetries());
console.log("DEFAULTS.retries after broken:", DEFAULTS.retries);
DEFAULTS.retries = 3; // put the shared object back for the second run

console.log("fixed:", fixedCheckoutRetries(), fixedCheckoutRetries());
console.log("fixed with override:", fixedCheckoutRetries({ retries: 0 }));
console.log("DEFAULTS.retries after fixed:", DEFAULTS.retries);
