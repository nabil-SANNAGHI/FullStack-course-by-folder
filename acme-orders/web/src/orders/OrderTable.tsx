// file: acme-orders/web/src/orders/OrderTable.tsx
import { createContext, Fragment, use, useState } from "react";
import type { ReactNode } from "react";
import type { Money } from "../domain/money.ts";
import { useFormatMoney } from "../tenant/TenantContext.tsx";

export type Order = {
  readonly id: string;
  readonly customer: string;
  readonly placedAt: string; // a calendar date, always in the ISO form "2026-11-20"
  readonly status: "pending" | "paid" | "shipped";
  readonly total: Money;
  // Client-only: set on the row shown before the server confirms it (Section 2.6.5).
  readonly optimistic?: true;
};

export type SortColumn = "placedAt" | "total" | "customer";
type Sort = { readonly column: SortColumn; readonly direction: "asc" | "desc" };
type TableState = {
  rows: readonly Order[];
  sort: Sort;
  sortBy: (column: SortColumn) => void;
};

const TableContext = createContext<TableState | null>(null); // private to this file

function useTable(part: string): TableState {
  const table = use(TableContext);
  if (table === null) throw new Error(`<${part}> must be used inside <OrderTable>`);
  return table;
}

// The sorted rows, for a body this file does not define (a windowed one, Section 2.10.8).
export function useOrderTableRows(): readonly Order[] {
  return useTable("OrderTable body").rows;
}

// Totals compare in minor units: one currency per tenant, which useFormatMoney checks.
function compare(a: Order, b: Order, column: SortColumn): number {
  if (column === "total") return a.total.amountMinor - b.total.amountMinor;
  // ISO dates of one fixed form ("2026-11-20") sort correctly as text.
  return a[column].localeCompare(b[column]);
}

type OrderTableProps = { orders: readonly Order[]; children: ReactNode };

// The root owns the sort and derives the sorted rows during render (Section 2.3.5).
// It renders no element of its own: the parts go wherever the caller puts them.
export function OrderTable({ orders, children }: OrderTableProps) {
  const [sort, setSort] = useState<Sort>({ column: "placedAt", direction: "desc" });
  const sign = sort.direction === "asc" ? 1 : -1;
  const rows = orders.toSorted((a, b) => sign * compare(a, b, sort.column));
  // The same column again flips the direction; a new column starts ascending.
  const sortBy = (column: SortColumn) =>
    setSort((current) =>
      current.column === column && current.direction === "asc"
        ? { column, direction: "desc" }
        : { column, direction: "asc" },
    );
  return <TableContext value={{ rows, sort, sortBy }}>{children}</TableContext>;
}

type SortHeaderProps = { column: SortColumn; children: ReactNode };

function SortHeader({ column, children }: SortHeaderProps) {
  const { sort, sortBy } = useTable("OrderTable.SortHeader");
  const direction = sort.direction === "asc" ? "ascending" : "descending";
  return (
    // aria-sort tells assistive technology how the table is sorted (Chapter 2.11).
    <th aria-sort={sort.column === column ? direction : "none"}>
      <button type="button" onClick={() => sortBy(column)}>
        {children}
      </button>
    </th>
  );
}

function DefaultRow({ order }: { order: Order }) {
  const formatMoney = useFormatMoney();
  // An optimistic row has no real id yet, and aria-busy says it is still changing.
  return (
    <tr aria-busy={order.optimistic}>
      <td>{order.optimistic ? "Saving..." : order.id}</td>
      <td>{order.customer}</td>
      <td>{order.placedAt}</td>
      <td>{order.status}</td>
      <td className="total">{formatMoney(order.total)}</td>
    </tr>
  );
}

const defaultRow = (order: Order) => <DefaultRow order={order} />;

// A render prop (Section 2.5.6): the caller may render each row; the key stays here.
function Rows({ children = defaultRow }: { children?: (order: Order) => ReactNode }) {
  const { rows } = useTable("OrderTable.Rows");
  return (
    <tbody>
      {rows.map((order) => (
        <Fragment key={order.id}>{children(order)}</Fragment>
      ))}
    </tbody>
  );
}

function Empty({ children }: { children: ReactNode }) {
  const { rows } = useTable("OrderTable.Empty");
  return rows.length === 0 ? <p className="empty">{children}</p> : null;
}

OrderTable.SortHeader = SortHeader;
OrderTable.Rows = Rows;
OrderTable.Empty = Empty;
