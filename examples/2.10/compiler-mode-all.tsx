// file: examples/2.10/compiler-mode-all.tsx
// A plain helper next to a component; compare infer and all (Section 2.10.6).
export function formatCents(cents: number) {
  const parts = { whole: Math.trunc(cents / 100), rest: cents % 100 };
  return `${parts.whole}.${String(parts.rest).padStart(2, "0")}`;
}

export function Total({ cents }: { cents: number }) {
  return <td>{formatCents(cents)}</td>;
}
