// file: examples/3.6/actions-app/app/outcomes/typed/page.tsx
import { orders } from "../store";
import { TypedForms } from "./TypedForms";

export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <main>
      <h1>Typed results</h1>
      <p id="orders">Orders: {orders.map((o) => o.id).join(" ")}</p>
      <TypedForms />
    </main>
  );
}
