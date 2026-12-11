// file: examples/3.6/actions-app/app/outcomes/page.tsx
import { orders } from "./store";
import {
  boom,
  openMissing,
  openTrapped,
  placePlain,
  refuseThrown,
} from "./outcomes-actions";

export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <main>
      <h1>Outcomes</h1>
      <p id="orders">Orders: {orders.map((o) => o.id).join(" ")}</p>
      <form id="place" action={placePlain}>
        <input name="sku" defaultValue="MUG-02" />
        <button type="submit">Place and redirect</button>
      </form>
      <form id="missing" action={openMissing}>
        <button type="submit">Call notFound</button>
      </form>
      <form id="trapnf" action={openTrapped}>
        <button type="submit">Call notFound inside try</button>
      </form>
      <form id="boom" action={boom}>
        <button type="submit">Throw</button>
      </form>
      <form id="thrown" action={refuseThrown}>
        <button type="submit">Refuse by throwing</button>
      </form>
    </main>
  );
}
