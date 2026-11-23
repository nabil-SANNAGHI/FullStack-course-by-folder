// file: examples/2.6/copy-into-state.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { createFakeApi, type FakeApi, type Order, type OrderInput } from "./fake-api.ts";

const input: OrderInput = { customer: "Grace", productId: "mug", quantity: 1 };

function useOrderCopy(api: FakeApi, refresh: number) {
  const [orders, setOrders] = useState<Order[]>([]);
  useEffect(() => {
    let ignore = false;
    void api.getOrders("acme-us").then((result) => {
      if (!ignore) setOrders(result);
    });
    return () => {
      ignore = true;
    };
  }, [api, refresh]);
  return [orders, setOrders] as const;
}

type Props = { api: FakeApi; refresh: number };

// Broken: treats the fetched list as client state and "places" the order locally.
function BrokenOrders({ api, refresh }: Props) {
  const [orders, setOrders] = useOrderCopy(api, refresh);
  function place() {
    const local: Order = { ...input, id: "A-local", totalMinor: 1200, status: "placed" };
    setOrders([...orders, local]);
  }
  return <button onClick={place}>{orders.map((o) => o.id).join(" ")}</button>;
}

// Fixed: write through the server, then read the server's list again.
function FixedOrders({ api, refresh }: Props) {
  const [version, setVersion] = useState(0);
  const [orders] = useOrderCopy(api, refresh + version);
  async function place() {
    await api.placeOrder("acme-us", input);
    setVersion((v) => v + 1);
  }
  const ids = orders.map((o) => o.id).join(" ");
  return <button onClick={() => void place()}>{ids}</button>;
}

for (const Orders of [BrokenOrders, FixedOrders]) {
  const api = createFakeApi({ latencyMs: 20 });
  const container = document.createElement("div");
  const root = createRoot(container);
  const show = async (label: string) => {
    await act(() => sleep(60)); // a pending write or read (20 ms each) has finished
    await act(() => sleep(60)); // and so has the read that a write triggers
    let server = "";
    await act(async () => {
      server = (await api.getOrders("acme-us")).map((o) => o.id).join(" ");
    });
    const screen = container.textContent;
    console.log(`  ${label.padEnd(10)} screen: ${screen}  server: ${server}`);
  };
  console.log(Orders.name);
  await act(() => root.render(<Orders api={api} refresh={1} />));
  await show("mounted");
  await act(() => container.querySelector("button")?.click());
  await show("placed");
  await act(() => root.render(<Orders api={api} refresh={2} />)); // a refresh
  await show("refreshed");
  await act(() => root.unmount());
}
await cleanup();
