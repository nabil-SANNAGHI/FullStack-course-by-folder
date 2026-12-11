// file: examples/3.6/invalidate-app/app/shop/page.tsx
export const instant = false;

import { cacheTag } from "next/cache";
import { headers } from "next/headers";
import { db } from "../store";
import {
  writeOnly,
  writeRefresh,
  writeRevalidatePath,
  writeRevalidateTag,
  writeUpdateTag,
} from "./actions";

async function getCachedPrice(): Promise<{ price: number; read: number }> {
  "use cache";
  cacheTag("price");
  db.cachedReads += 1;
  console.log(`cached read ${db.cachedReads} computed`);
  return { price: db.price, read: db.cachedReads };
}

export default async function ShopPage() {
  await headers();
  console.log("page rendered");
  const cached = await getCachedPrice();
  return (
    <form>
      <p id="cached">cached price {cached.price} (read {cached.read})</p>
      <p id="live">live price {db.price}</p>
      <button formAction={writeOnly}>write only</button>
      <button formAction={writeUpdateTag}>updateTag</button>
      <button formAction={writeRevalidateTag}>revalidateTag max</button>
      <button formAction={writeRevalidatePath}>revalidatePath</button>
      <button formAction={writeRefresh}>refresh</button>
    </form>
  );
}
