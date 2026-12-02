// file: examples/1.3/tenant-defaults.mts
interface TenantSettings {
  currency: string;
  shipping: { feeMinor: number; freeFromMinor: number }; // integer cents
  channels: string[];
}

// recursion: deepFreeze calls itself on every nested object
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
deepFreeze(defaults);

const acme = structuredClone(defaults); // a deep copy each tenant may change
const globex = structuredClone(defaults);
acme.shipping.feeMinor = 0;
acme.channels.push("sms");

try {
  defaults.shipping.feeMinor = 0; // a bug: writing to the shared defaults
} catch (error) {
  console.log(String(error));
}
console.log(acme.shipping, acme.channels);
console.log(globex.shipping, globex.channels);
console.log(defaults.shipping, Object.isFrozen(acme));
