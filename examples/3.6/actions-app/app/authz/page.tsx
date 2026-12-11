// file: examples/3.6/actions-app/app/authz/page.tsx
import { orders } from "./store";
import { cancelChecked, cancelUnchecked } from "./authz-actions";

export const dynamic = "force-dynamic";

export default function Page() {
  const mine = orders[0];
  if (mine === undefined) return null;
  return (
    <main>
      <p id="state">{orders.map((o) => `${o.id}:${o.status}`).join(" ")}</p>
      <form id="unchecked" action={cancelUnchecked.bind(null, mine.id)}>
        <button type="submit">Cancel {mine.id} (unchecked)</button>
      </form>
      <form id="checked" action={cancelChecked.bind(null, mine.id)}>
        <button type="submit">Cancel {mine.id} (checked)</button>
      </form>
    </main>
  );
}
