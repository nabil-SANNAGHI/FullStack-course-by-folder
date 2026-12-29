// file: examples/5.2/unvalidated-routes.mts
// A check by hand: read the route table (listRoutes(), Section 5.1.10, never Layer),
// post garbage to every route that is not a read, and flag what answers 2xx.
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { buildApp } from "./returns-app.mts";

type Entry = { path: string | RegExp; methods?: string[]; router?: Lister };
type Lister = { stack: unknown[]; listRoutes?: () => Entry[] };
const READS = ["GET", "HEAD", "*"];

function writes(router: Lister, prefix = ""): string[] {
  if (typeof router.listRoutes !== "function") return [];
  return router.listRoutes().flatMap((entry) => {
    const path = prefix + String(entry.path);
    if (entry.router) return writes(entry.router, path);
    const methods = (entry.methods ?? []).filter((m) => !READS.includes(m));
    return methods.map((method) => `${method} ${path.replace(/:\w+/g, "x")}`);
  });
}

for (const forgotten of [true, false]) {
  const app = buildApp(forgotten);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  let open = 0;
  try {
    for (const route of writes(app.router as unknown as Lister)) {
      const [method, path] = route.split(" ");
      const res = await fetch(`http://127.0.0.1:${port}${path}`, {
        method,
        body: '{"garbage":true}',
        headers: { "content-type": "application/json" },
      });
      if (res.ok) open++;
      console.log(`${route.padEnd(17)} ${res.status}${res.ok ? "  NOT VALIDATED" : ""}`);
    }
  } finally {
    server.close();
    await once(server, "close");
  }
  console.log(`validate forgotten: ${forgotten}, routes that took garbage: ${open}\n`);
}
