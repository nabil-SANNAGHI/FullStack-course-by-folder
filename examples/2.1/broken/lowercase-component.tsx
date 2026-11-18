// file: examples/2.1/broken/lowercase-component.tsx
function productBadge({ label }: { label: string }) {
  return <strong>{label}</strong>;
}

export function Header() {
  return <header><productBadge label="New" /></header>;
}
