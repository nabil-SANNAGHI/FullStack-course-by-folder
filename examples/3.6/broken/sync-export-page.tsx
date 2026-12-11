// file: examples/3.6/broken/sync-export-page.tsx
import { price } from "./sync-export";

export default async function Page() {
  return <p>{await price(1000)}</p>;
}
