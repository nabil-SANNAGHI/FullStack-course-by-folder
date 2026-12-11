// file: examples/3.6/actions-app/app/forms/page.tsx
import { cart } from "../cart-store";
import { add, removeLast } from "./form-actions";
import { LocalForm } from "./LocalForm";

export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <main>
      <p id="lines">Cart lines: {cart.length}</p>
      <form action={add}>
        <input name="sku" defaultValue="MUG-01" />
        <button type="submit">Add</button>
        <button type="submit" formAction={removeLast}>Remove last</button>
      </form>
      <LocalForm />
    </main>
  );
}
