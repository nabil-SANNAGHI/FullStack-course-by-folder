"use client";

export function SaleBanner({ endsAt }: { endsAt: Date }) {
  return <p>{`Sale ends ${endsAt.toISOString()}`}</p>;
}
