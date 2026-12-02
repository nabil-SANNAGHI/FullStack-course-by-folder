// file: examples/1.3/solutions/ex-shallow-freeze.mts
// Starts from examples/1.3/exercises/ex-shallow-freeze.mts.
// Amounts are integer cents (Section 1.2.2; minor units: Chapter 1.4).
interface TenantSettings {
  currency: string;
  shipping: { feeMinor: number; freeFromMinor: number };
  channels: string[];
}

// Recursion: deepFreeze calls itself on every nested object (Section 1.3.6).
function deepFreeze(value: unknown): void {
  if (typeof value !== "object" || value === null) return; // primitives: nothing to do
  Object.freeze(value);
  for (const child of Object.values(value)) deepFreeze(child); // own values
}

const defaults: TenantSettings = {
  currency: "EUR",
  shipping: { feeMinor: 495, freeFromMinor: 5000 },
  channels: ["email"],
};
deepFreeze(defaults); // Fixed: every nested object and array is frozen too

// One tenant's code writes to the shared defaults by mistake: both writes now throw.
try {
  defaults.shipping.feeMinor = 0;
} catch (error) {
  console.log(String(error));
}
try {
  defaults.channels.push("sms");
} catch (error) {
  console.log(String(error));
}
console.log("default fee for every tenant:", defaults.shipping.feeMinor);
