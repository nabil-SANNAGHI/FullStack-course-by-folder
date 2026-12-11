// file: examples/3.6/actions-app/app/pending/page.tsx
import { cart } from "../cart-store";
import { slowAdd } from "./pending-actions";
import { SameComponentForm } from "./SameComponentForm";
import { SubmitButton } from "./SubmitButton";

export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <main>
      <p id="lines">Cart lines: {cart.length}</p>
      <form action={slowAdd} id="child">
        <input name="sku" defaultValue="MUG-01" />
        <SubmitButton label="Add" />
      </form>
      <SameComponentForm />
    </main>
  );
}
