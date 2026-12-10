// file: examples/1.3/validated-settings.mts
interface Settings {
  currency: string;
  shippingFeeMinor: number; // integer cents (Section 1.2.2; Chapter 1.4)
  freeFromMinor: number;
}

// ProxyHandler<object>: the type of a handler for any object target
const validated: ProxyHandler<object> = {
  // runs on every assignment through the proxy
  set(target, key, value: unknown, receiver): boolean {
    const name = String(key);
    const isCents = typeof value === "number" && Number.isInteger(value) && value >= 0;
    // endsWith: true when the string ends with this text
    if (name.endsWith("Minor") && !isCents) {
      // throw stops the function; error classes are Chapter 1.7
      throw new RangeError(`${name} must be non-negative integer cents`);
    }
    return Reflect.set(target, key, value, receiver); // the default write
  },
};

const stored: Settings = { currency: "EUR", shippingFeeMinor: 495, freeFromMinor: 5000 };
// the type argument tells TypeScript what the proxy looks like (generics: Section 1.11.3)
const settings = new Proxy<Settings>(stored, validated);

settings.shippingFeeMinor = 0; // free shipping: accepted
try {
  settings.freeFromMinor = 49.5; // euros typed where cents belong
} catch (error) {
  console.log(String(error));
}
console.log(stored);
