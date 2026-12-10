"use client";

export function TenantLabel({ tenant }: { tenant: string }) {
  return <p>{`Tenant: ${tenant}`}</p>;
}
