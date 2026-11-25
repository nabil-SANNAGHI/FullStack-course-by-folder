// file: examples/2.10/audit/StatusList.tsx
export function StatusList({ statuses }: { statuses: string[] }) {
  statuses.sort(); // sorts the parent's array in place during render
  return <ul>{statuses.map((s) => <li key={s}>{s}</li>)}</ul>;
}
