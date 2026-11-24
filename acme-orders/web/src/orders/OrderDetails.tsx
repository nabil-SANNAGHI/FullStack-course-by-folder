// file: acme-orders/web/src/orders/OrderDetails.tsx
import { useOrder } from "../api/queries.ts";
import { useFormatMoney } from "../tenant/TenantContext.tsx";
import "./order-details.css"; // Vite puts this CSS in the lazy chunk's stylesheet

type OrderDetailsProps = { orderId: string; onClose: () => void };

// A default export, because lazy() expects a module whose default is the component.
export default function OrderDetails({ orderId, onClose }: OrderDetailsProps) {
  const { data: order } = useOrder(orderId); // suspends until the order is cached
  const formatMoney = useFormatMoney();
  return (
    <aside className="order-details" aria-label={`Order ${order.id}`}>
      <h3>Order {order.id}</h3>
      <dl>
        <dt>Customer</dt>
        <dd>{order.customer}</dd>
        <dt>Placed</dt>
        <dd>{order.placedAt}</dd>
        <dt>Status</dt>
        <dd>{order.status}</dd>
        <dt>Total</dt>
        <dd>{formatMoney(order.total)}</dd>
      </dl>
      <button type="button" onClick={onClose}>Close</button>
    </aside>
  );
}
