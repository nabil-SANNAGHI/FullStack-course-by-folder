// file: examples/3.6/clinic-app/app/silent/getPrice.ts
import { cacheTag } from "next/cache";
import { store } from "../store";

export async function getPrice(): Promise<number> {
  "use cache";
  cacheTag("price");
  return store.price;
}
