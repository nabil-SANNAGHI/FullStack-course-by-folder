// file: examples/3.6/clinic-app/app/silent/page.tsx
import { raiseBroken, raiseFixed } from "./actions";
import { getPrice } from "./getPrice";

export default async function Page() {
  const price = await getPrice();
  return (
    <main>
      <p id="price">{`price ${price}`}</p>
      <form id="broken" action={raiseBroken}>
        <button type="submit">Raise</button>
      </form>
      <form id="fixed" action={raiseFixed}>
        <button type="submit">Raise and invalidate</button>
      </form>
    </main>
  );
}
