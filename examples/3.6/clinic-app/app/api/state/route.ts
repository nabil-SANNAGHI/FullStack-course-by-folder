// file: examples/3.6/clinic-app/app/api/state/route.ts
import { connection } from "next/server";
import { store } from "../../store";

// The ground truth the probes compare the page against.
export async function GET(): Promise<Response> {
  await connection();
  const { price, orders, charges, products } = store;
  return Response.json({ price, orders, charges, products });
}
