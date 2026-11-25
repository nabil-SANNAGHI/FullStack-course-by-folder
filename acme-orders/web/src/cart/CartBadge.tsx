// file: acme-orders/web/src/cart/CartBadge.tsx
import { useCartStore } from "../store/CartStoreProvider.tsx";
import { selectItemCount } from "../store/cartStore.ts";

// In the page header, far from Cart: it re-renders only when the count changes.
export function CartBadge() {
  const count = useCartStore(selectItemCount);
  return <span className="cart-badge">Cart ({count})</span>;
}
