// file: examples/3.6/actions-app/app/outcomes/orders/[id]/page.tsx
import { notFound } from "next/navigation";
import { orders } from "../../store";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = orders.find((o) => o.id === id);
  if (order === undefined) notFound();
  return <h1 id="order">Order {order.id}: {order.sku}</h1>;
}
