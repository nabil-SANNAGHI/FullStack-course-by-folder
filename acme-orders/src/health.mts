// file: acme-orders/src/health.mts
export interface HealthStatus {
  readonly service: "acme-orders";
  readonly status: "ok";
}

export function getHealth(): HealthStatus {
  return { service: "acme-orders", status: "ok" };
}
