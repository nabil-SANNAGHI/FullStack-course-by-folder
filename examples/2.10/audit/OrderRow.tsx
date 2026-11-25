// file: examples/2.10/audit/OrderRow.tsx
export function OrderRow({ id, total }: { id: string; total: number }) {
  return (
    <tr>
      <td>{id}</td>
      <td>{total}</td>
    </tr>
  );
}
