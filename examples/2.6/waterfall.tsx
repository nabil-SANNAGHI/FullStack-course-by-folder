// file: examples/2.6/waterfall.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, useEffect, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient, QueryClientProvider, queryOptions, useQuery,
} from "@tanstack/react-query";
import { createFakeApi, type Order } from "./fake-api.ts";

const api = createFakeApi({ latencyMs: 100 });
let startedAt = 0;
// Milliseconds since the page mounted, rounded to 50: raw timings vary by a few ms.
const ms = () => Math.round((performance.now() - startedAt) / 50) * 50;
const logStart = (name: string) => console.log(`  ${ms()} ms: start ${name}`);

const orderQuery = queryOptions({
  queryKey: ["tenants", "acme-us", "orders", "A-1002"],
  queryFn: ({ signal }) => (logStart("order"), api.getOrder("acme-us", "A-1002", signal)),
});
const productsQuery = queryOptions({
  queryKey: ["tenants", "acme-us", "products"],
  queryFn: ({ signal }) => (logStart("products"), api.getProducts("acme-us", signal)),
});
const ordersQuery = queryOptions({
  queryKey: ["tenants", "acme-us", "orders"],
  queryFn: ({ signal }) => (logStart("orders"), api.getOrders("acme-us", signal)),
});

function Shown({ text }: { text: string }) {
  useEffect(() => console.log(`  ${ms()} ms: shown: ${text}`), [text]);
  return <p>{text}</p>;
}

// Nested: each child mounts, and so starts its query, after its parent's data.
function NestedPage() {
  const order = useQuery(orderQuery);
  if (!order.data) return <p>Loading order</p>;
  return <Product order={order.data} />;
}
function Product({ order }: { order: Order }) {
  const products = useQuery(productsQuery);
  if (!products.data) return <p>Loading product</p>;
  const name = products.data.find((p) => p.id === order.productId)?.name ?? "?";
  return <History order={order} productName={name} />;
}
function History({ order, productName }: { order: Order; productName: string }) {
  const orders = useQuery(ordersQuery);
  if (!orders.data) return <p>Loading history</p>;
  const count = orders.data.filter((o) => o.customer === order.customer).length;
  return <Shown text={`${order.id} ${productName}, ${order.customer}: ${count} order`} />;
}

// Hoisted: the page knows every input, so all three queries start on mount.
function HoistedPage() {
  const order = useQuery(orderQuery);
  const products = useQuery(productsQuery);
  const orders = useQuery(ordersQuery);
  if (!order.data || !products.data || !orders.data) return <p>Loading</p>;
  const { id, productId, customer } = order.data;
  const name = products.data.find((p) => p.id === productId)?.name ?? "?";
  const count = orders.data.filter((o) => o.customer === customer).length;
  return <Shown text={`${id} ${name}, ${customer}: ${count} order`} />;
}

const pages: Record<string, () => ReactNode> = {
  nested: () => <NestedPage />,
  hoisted: () => <HoistedPage />,
};
for (const [name, page] of Object.entries(pages)) {
  console.log(name);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const root = createRoot(document.createElement("div"));
  startedAt = performance.now();
  await act(() =>
    root.render(<QueryClientProvider client={queryClient}>{page()}</QueryClientProvider>),
  );
  await act(() => sleep(400));
  await act(() => root.unmount());
  queryClient.clear();
}
await cleanup();
