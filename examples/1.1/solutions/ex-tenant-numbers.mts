// file: examples/1.1/solutions/ex-tenant-numbers.mts
export interface TenantNumbers {
  readonly next: (tenantId: string) => string;
  readonly restore: (tenantId: string, lastIssued: number) => void;
  readonly reset: (tenantId: string) => void;
}

const FIRST_NUMBER = 1001;

export function createTenantNumbers(
  prefixFor: (tenantId: string) => string,
): TenantNumbers {
  // Tenant id -> the next number to issue. Only the three functions below can reach it.
  const nextByTenant = new Map<string, number>();
  return {
    next: (tenantId) => {
      const number = nextByTenant.get(tenantId) ?? FIRST_NUMBER;
      nextByTenant.set(tenantId, number + 1);
      return `${prefixFor(tenantId)}-${number}`;
    },
    restore: (tenantId, lastIssued) => {
      if (!Number.isInteger(lastIssued) || lastIssued < 1) {
        throw new RangeError(`lastIssued must be a positive integer, got ${lastIssued}`);
      }
      nextByTenant.set(tenantId, lastIssued + 1);
    },
    reset: (tenantId) => {
      nextByTenant.delete(tenantId); // the next call starts again at FIRST_NUMBER
    },
  };
}
