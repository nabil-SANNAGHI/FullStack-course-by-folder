export function Skeleton({ label }: { label: string }) {
  return <div className="skeleton" aria-busy="true">{label}</div>;
}
