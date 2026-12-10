// Starter for Challenge 2 (Section 1.10.11). The annotation on `tenants` widens the
// table to an index signature: every key is allowed, and every read may be undefined
// (the project's tsconfig turns on noUncheckedIndexedAccess), hence the ! and the as.
// This module only exports; config-demo.mts prints.
interface Feature {
  readonly enabled: boolean;
  readonly limit: number;
}

export const tenants: { [tenant: string]: Feature } = {
  acme: { enabled: true, limit: 50 },
  globex: { enabled: false, limit: 0 },
  initech: { enabled: true, limit: 10 },
};

export function summary(): string[] {
  const acme = tenants.acme!;
  const globex = tenants["globex"]!;
  const initech = tenants.initech as Feature;
  return [
    `acme: ${acme.enabled ? "on" : "off"}, limit ${acme.limit}`,
    `globex: ${globex.enabled ? "on" : "off"}, limit ${globex.limit}`,
    `initech: ${initech.enabled ? "on" : "off"}, limit ${initech.limit}`,
  ];
}
