// Starter for the exercise "Guided: frozen defaults" (Section 1.3.10). Copy this file
// to examples/1.3/solutions/ex-shallow-freeze.mts and fix it there.
// Amounts are integer cents (Section 1.2.2; minor units: Chapter 1.4).
interface TenantSettings {
  currency: string;
  shipping: { feeMinor: number; freeFromMinor: number };
  channels: string[];
}

const defaults: TenantSettings = {
  currency: "EUR",
  shipping: { feeMinor: 495, freeFromMinor: 5000 },
  channels: ["email"],
};
Object.freeze(defaults); // Bug: freezes the top level only (Section 1.3.6)

// One tenant's code writes to the shared defaults by mistake.
try {
  defaults.shipping.feeMinor = 0;
} catch (error) {
  console.log(String(error)); // never runs: the write succeeds
}
console.log("default fee for every tenant:", defaults.shipping.feeMinor);
