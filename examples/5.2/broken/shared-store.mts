// file: examples/5.2/broken/shared-store.mts
// The mistake: the store is created at module level (layers/orders/repository.mts), so
// two apps built in one process share it, and a test cannot start from an empty one.
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { layeredApp } from "../layers/app.mts";

const first = layeredApp().listen(0, "127.0.0.1");
const second = layeredApp().listen(0, "127.0.0.1");
await Promise.all([once(first, "listening"), once(second, "listening")]);
const url = (s: typeof first, path: string) =>
  `http://127.0.0.1:${(s.address() as AddressInfo).port}${path}`;
try {
  await fetch(url(first, "/orders"), {
    method: "POST",
    body: '{"ref":"PO-1","qty":2}',
    headers: { "content-type": "application/json" },
  });
  const [a, b] = [await fetch(url(first, "/orders/PO-1")),
    await fetch(url(second, "/orders/PO-1"))];
  console.log(`first app:  GET /orders/PO-1 -> ${a.status}`);
  console.log(`second app: GET /orders/PO-1 -> ${b.status} (expected 404)`);
} finally {
  first.close();
  second.close();
  await Promise.all([once(first, "close"), once(second, "close")]);
}
