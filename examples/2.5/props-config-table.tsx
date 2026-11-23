// file: examples/2.5/props-config-table.tsx
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";

type Order = { id: string; customer: string; status: "pending" | "paid" | "shipped" };
const orders: Order[] = [{ id: "A-1", customer: "Ito", status: "paid" }];

// One component, one prop per request. Each prop was added by a different team.
type ConfigTableProps = {
  orders: Order[];
  showStatus?: boolean;
  emptyText?: string;
  renderRow?: (order: Order) => ReactNode; // custom cells for one screen
};

function ConfigTable({ orders, showStatus, emptyText, renderRow }: ConfigTableProps) {
  if (orders.length === 0) return <p>{emptyText ?? "No orders"}</p>;
  return (
    <table>
      <thead>
        <tr><th>Id</th><th>Customer</th>{showStatus && <th>Status</th>}</tr>
      </thead>
      <tbody>
        {orders.map((order) => (
          <tr key={order.id}>
            {renderRow ? renderRow(order) : (
              <>
                <td>{order.id}</td><td>{order.customer}</td>
                {showStatus && <td>{order.status}</td>}
              </>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// Nobody tried showStatus together with renderRow.
const customRow = (order: Order) => <><td>{order.id}</td><td>{order.customer}</td></>;
const table = <ConfigTable orders={orders} showStatus renderRow={customRow} />;
const html = renderToString(table);
console.log(html.replace("<tbody>", "\n<tbody>"));
