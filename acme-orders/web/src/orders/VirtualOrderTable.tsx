// file: acme-orders/web/src/orders/VirtualOrderTable.tsx
import { useState } from "react";
import type { ReactNode } from "react";
import { windowRange } from "../perf/windowRange.ts";
import { OrderTable, useOrderTableRows } from "./OrderTable.tsx";
import type { Order } from "./OrderTable.tsx";

const COLUMNS = 5;

type Layout = { rowHeight: number; viewportHeight: number; overscan: number };
type RenderCells = (order: Order) => ReactNode; // the <td>s of one order's row

type VirtualOrderTableProps = Partial<Layout> & {
  orders: readonly Order[];
  children: RenderCells;
  empty: ReactNode; // shown instead of rows when there are no orders
};

// The compound OrderTable (Section 2.5.6) with a windowed body (Section 2.10.7): sorting
// still applies to every order; only the rows in view are in the DOM.
export function VirtualOrderTable(props: VirtualOrderTableProps) {
  const { orders, children, empty, rowHeight = 36, viewportHeight = 432 } = props;
  const layout = { rowHeight, viewportHeight, overscan: props.overscan ?? 5 };
  return (
    <OrderTable orders={orders}>
      <Viewport layout={layout} renderCells={children} />
      <OrderTable.Empty>{empty}</OrderTable.Empty>
    </OrderTable>
  );
}

type ViewportProps = { layout: Layout; renderCells: RenderCells };

// scrollTop lives here, inside OrderTable: a scroll re-renders this part only, so the
// root does not sort 5,000 orders again on every scroll event.
function Viewport({ layout, renderCells }: ViewportProps) {
  const { rowHeight, viewportHeight, overscan } = layout;
  const rows = useOrderTableRows();
  const [scrollTop, setScrollTop] = useState(0);
  const { first, last } = windowRange({
    scrollTop, rowHeight, viewportHeight, overscan, count: rows.length,
  });
  // The same number sets the rows' height and the arithmetic; nowrap keeps each row on
  // one line, so no row grows taller than the windowing assumes.
  const rowStyle = { height: rowHeight, whiteSpace: "nowrap" } as const;
  return (
    <div
      className="order-viewport"
      // maxHeight: a short list shrinks the box; a long one scrolls inside it.
      style={{ maxHeight: viewportHeight, overflowY: "auto" }}
      tabIndex={0} // keyboard users can focus the box and scroll it with the arrows
      onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
    >
      {/* The header is row 1, so the table has rows.length + 1 rows (MDN). */}
      <table aria-rowcount={rows.length + 1}>
        <thead>
          <tr aria-rowindex={1}>
            <th>Order</th>
            <OrderTable.SortHeader column="customer">Customer</OrderTable.SortHeader>
            <OrderTable.SortHeader column="placedAt">Placed</OrderTable.SortHeader>
            <th>Status</th>
            <OrderTable.SortHeader column="total">Total</OrderTable.SortHeader>
          </tr>
        </thead>
        <tbody>
          {first > 0 && <Spacer height={first * rowHeight} />}
          {rows.slice(first, last).map((order, i) => (
            // Keyed by order id, never by window position (Section 2.10.9).
            <tr
              key={order.id}
              aria-rowindex={first + i + 2}
              aria-busy={order.optimistic}
              style={rowStyle}
            >
              {renderCells(order)}
            </tr>
          ))}
          {last < rows.length && <Spacer height={(rows.length - last) * rowHeight} />}
        </tbody>
      </table>
    </div>
  );
}

// Stands in for the rows outside the window; hidden from assistive technology.
function Spacer({ height }: { height: number }) {
  return (
    <tr aria-hidden="true" style={{ height }}>
      <td colSpan={COLUMNS} />
    </tr>
  );
}
