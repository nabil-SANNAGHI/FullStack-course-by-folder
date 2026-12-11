// file: examples/3.6/actions-app/app/page.tsx
import { addToCart } from "./actions";
import { cart } from "./cart-store";

export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <form action={addToCart}>
      <input type="hidden" name="sku" value="MUG-01" />
      <p data-lines={cart.length}>Cart lines: {cart.length}</p>
      <button type="submit">Add MUG-01</button>
    </form>
  );
}
