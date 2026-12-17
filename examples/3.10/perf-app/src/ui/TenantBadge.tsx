"use client";

export function TenantBadge({ tenant }: { tenant: string }) {
  return <span data-tenant={tenant}>{`Tenant: ${tenant}`}</span>;
}
