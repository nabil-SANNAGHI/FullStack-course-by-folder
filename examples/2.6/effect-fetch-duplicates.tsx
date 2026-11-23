// file: examples/2.6/effect-fetch-duplicates.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { createFakeApi, type Order } from "./fake-api.ts";

const api = createFakeApi({ latencyMs: 50 });

// Section 2.4.3 style: every reader fetches its own copy in an effect.
function useOrders(tenantId: string): Order[] | null {
  const [orders, setOrders] = useState<Order[] | null>(null);
  useEffect(() => {
    let ignore = false;
    void api.getOrders(tenantId).then((result) => {
      if (!ignore) setOrders(result);
    });
    return () => {
      ignore = true;
    };
  }, [tenantId]);
  return orders;
}

function Badge() {
  const orders = useOrders("acme-us");
  return <p>badge: {orders?.length ?? "..."}</p>;
}

function Table() {
  const orders = useOrders("acme-us");
  return <p>table: {orders?.map((o) => o.id).join(" ") ?? "loading"}</p>;
}

function Drawer() {
  const orders = useOrders("acme-us");
  return <p>drawer: {orders?.length ?? "..."} orders</p>;
}

function App({ drawer, tableKey }: { drawer: boolean; tableKey: number }) {
  return (
    <>
      <Badge />
      <Table key={tableKey} />
      {drawer && <Drawer />}
    </>
  );
}

const container = document.createElement("div");
const root = createRoot(container);
async function step(label: string, drawer: boolean, tableKey: number) {
  await act(() => root.render(<App drawer={drawer} tableKey={tableKey} />));
  await act(() => sleep(100)); // every fake response (50 ms) has arrived
  const screen = [...container.querySelectorAll("p")].map((p) => p.textContent);
  console.log(`${label} (calls: ${api.calls})\n  ${screen.join(" | ")}`);
}

await step("badge + table mount", false, 1); // no <StrictMode>: counts are not doubled
await step("drawer opens", true, 1);
await step("table remounts", true, 2);
await api.placeOrder("acme-us", { customer: "Grace", productId: "mug", quantity: 1 });
await step("after a write", true, 2);
await step("table remounts again", true, 3);

await act(() => root.unmount());
await cleanup();
