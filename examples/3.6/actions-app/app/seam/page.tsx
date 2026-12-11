// file: examples/3.6/actions-app/app/seam/page.tsx
import { cart } from "../cart-store";
import { ReserveButton } from "./ReserveButton";

export const dynamic = "force-dynamic";

export default function Page() {
  const warehouse = "WAREHOUSE-EAST-7";

  async function markPicked(): Promise<void> {
    "use server";
    cart.push(`picked from ${warehouse}`);
  }

  return (
    <main>
      <ReserveButton sku="MUG-01" />
      <form action={markPicked}>
        <button type="submit">Mark picked</button>
      </form>
    </main>
  );
}
