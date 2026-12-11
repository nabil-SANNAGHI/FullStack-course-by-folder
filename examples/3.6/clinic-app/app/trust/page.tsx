// file: examples/3.6/clinic-app/app/trust/page.tsx
import { buyChecked, buyTrusting } from "./actions";

export default function Page() {
  return (
    <main>
      <form id="trusting" action={buyTrusting}>
        <input type="hidden" name="sku" value="mug-01" />
        <input type="hidden" name="priceCents" value="1200" />
        <button type="submit">Buy mug</button>
      </form>
      <form id="checked" action={buyChecked}>
        <input type="hidden" name="sku" value="mug-01" />
        <button type="submit">Buy mug</button>
      </form>
    </main>
  );
}
