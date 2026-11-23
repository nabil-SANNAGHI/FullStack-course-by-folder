// file: examples/2.5/solutions/ex-data-table.tsx
import type { ReactNode } from "react";

// One member per key K, so `render` receives T[K], the type of that column's value.
export type Column<T> = {
  [K in keyof T]: { key: K; header: string; render?: (value: T[K], row: T) => ReactNode };
}[keyof T];

type DataTableProps<T> = {
  rows: readonly T[];
  columns: readonly Column<T>[];
  getKey: (row: T) => string;
};

export function DataTable<T>({ rows, columns, getKey }: DataTableProps<T>) {
  return (
    <table>
      <thead>
        <tr>
          {columns.map((column) => <th key={String(column.key)}>{column.header}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={getKey(row)}>
            {columns.map((column) => (
              <td key={String(column.key)}>
                {column.render
                  ? column.render(row[column.key], row)
                  : String(row[column.key])}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
