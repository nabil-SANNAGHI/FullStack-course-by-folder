// file: examples/2.7/solutions/ex-use-product.tsx
import { cleanup, sleep } from "../dom.ts";
import { act, Suspense, use } from "react";
import { createRoot } from "react-dom/client";
import { createFakeApi } from "../fake-api.ts";
import { cached, clearCache } from "../promise-cache.ts";

const api = createFakeApi({ latencyMs: 50 });

function ProductPanel({ tenantId }: { tenantId: string }) {
  // The key holds every input, so each render gets the same promise for one tenant.
  const products = use(cached(`products ${tenantId}`, () => api.getProducts(tenantId)));
  return <ul>{products.map((p) => <li key={p.id}>{p.name}</li>)}</ul>;
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() =>
  root.render(
    <Suspense fallback={<p>Loading products...</p>}>
      <ProductPanel tenantId="acme-us" />
    </Suspense>,
  ),
); // no <StrictMode>
console.log(`first:  ${container.innerHTML}`);
await act(() => sleep(100)); // the fake response (50 ms) has arrived
console.log(`100 ms: ${container.innerHTML}`);
console.log(`calls: ${api.calls}`);
await act(() => root.unmount());
clearCache();
await cleanup();
