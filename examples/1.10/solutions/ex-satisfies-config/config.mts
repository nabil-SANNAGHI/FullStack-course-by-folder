// file: examples/1.10/solutions/ex-satisfies-config/config.mts
interface Feature {
  readonly enabled: boolean;
  readonly limit: number;
}

export const tenants = {
  acme: { enabled: true, limit: 50 },
  globex: { enabled: false, limit: 0 },
  initech: { enabled: true, limit: 10 },
} as const satisfies { acme: Feature; globex: Feature; initech: Feature };

export function summary(): string[] {
  const { acme, globex, initech } = tenants;
  return [
    `acme: ${acme.enabled ? "on" : "off"}, limit ${acme.limit}`,
    `globex: ${globex.enabled ? "on" : "off"}, limit ${globex.limit}`,
    `initech: ${initech.enabled ? "on" : "off"}, limit ${initech.limit}`,
  ];
}
