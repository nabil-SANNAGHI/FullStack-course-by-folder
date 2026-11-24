// file: acme-orders/web/src/orders/RecentOrders.tsx
import { useOrders } from "../api/queries.ts";
import { OrderTable } from "./OrderTable.tsx";

// Moved from App.tsx: the same compound table, now fed by the orders query.
export function RecentOrders() {
  const orders = useOrders();
  return (
    <section aria-label="Recent orders">
      <h2>Recent orders</h2>
      {orders.isPending && <p className="loading">Loading orders...</p>}
      {orders.isError && (
        <p role="alert">
          Could not load orders: {orders.error.message}{" "}
          <button type="button" onClick={() => void orders.refetch()}>
            Retry
          </button>
        </p>
      )}
      {orders.isSuccess && (
        <OrderTable orders={orders.data}>
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <OrderTable.SortHeader column="customer">Customer</OrderTable.SortHeader>
                <OrderTable.SortHeader column="placedAt">Placed</OrderTable.SortHeader>
                <th>Status</th>
                <OrderTable.SortHeader column="total">Total</OrderTable.SortHeader>
              </tr>
            </thead>
            <OrderTable.Rows />
          </table>
          <OrderTable.Empty>No orders yet.</OrderTable.Empty>
        </OrderTable>
      )}
    </section>
  );
}
