// file: examples/2.6/solutions/ex-waterfall-fix.tsx
import { cleanup, sleep } from "../dom.ts";
import { act, useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient, QueryClientProvider, queryOptions, useQuery, useQueryClient,
} from "@tanstack/react-query";

let startedAt = 0;
// Milliseconds since the hover, rounded down to 50: each step adds a few ms of work.
const ms = () => Math.floor((performance.now() - startedAt) / 50) * 50;

// A fake endpoint with 100 ms latency that logs when each request starts.
async function get<T>(name: string, value: T): Promise<T> {
  console.log(`  ${ms()} ms: start ${name}`);
  await sleep(100);
  return value;
}

type Lines = { items: string[]; shipmentId: string };
// staleTime 30_000 on all three, so a prefetched answer is still fresh at the click.
const customerQuery = queryOptions({
  queryKey: ["tenants", "acme-us", "orders", "A-1001", "customer"],
  queryFn: () => get("customer", "Ada"),
  staleTime: 30_000,
});
const linesQuery = queryOptions({
  queryKey: ["tenants", "acme-us", "orders", "A-1001", "lines"],
  queryFn: () => get<Lines>("lines", { items: ["2 x Mug"], shipmentId: "S-9" }),
  staleTime: 30_000,
});
const shipmentQuery = (shipmentId: string) =>
  queryOptions({
    queryKey: ["tenants", "acme-us", "shipments", shipmentId],
    queryFn: () => get("shipment", `${shipmentId} in transit`),
    staleTime: 30_000,
  });

function Shown({ text }: { text: string }) {
  useEffect(() => console.log(`  ${ms()} ms: shown: ${text}`), [text]);
  return <p>{text}</p>;
}

// Before: each level mounts, and so starts its query, after its parent's data.
function NestedOrder() {
  const customer = useQuery(customerQuery);
  if (!customer.data) return <p>Loading customer</p>;
  return <NestedLines customer={customer.data} />;
}
function NestedLines({ customer }: { customer: string }) {
  const lines = useQuery(linesQuery);
  if (!lines.data) return <p>Loading lines</p>;
  return <NestedShipment customer={customer} lines={lines.data} />;
}
function NestedShipment({ customer, lines }: { customer: string; lines: Lines }) {
  const shipment = useQuery(shipmentQuery(lines.shipmentId));
  if (!shipment.data) return <p>Loading shipment</p>;
  return <Shown text={`${customer}: ${lines.items.join(", ")}, ${shipment.data}`} />;
}

// After: customer and lines start together; only the shipment waits, for the lines.
function HoistedOrder() {
  const customer = useQuery(customerQuery);
  const lines = useQuery(linesQuery);
  const shipmentId = lines.data?.shipmentId ?? "";
  const shipment = useQuery({ ...shipmentQuery(shipmentId), enabled: shipmentId !== "" });
  if (!customer.data || !lines.data || !shipment.data) return <p>Loading</p>;
  return <Shown text={`${customer.data}: ${lines.data.items.join(", ")}, ${
    shipment.data}`} />;
}

function OrderRow({ prefetch, onOpen }: { prefetch: boolean; onOpen: () => void }) {
  const queryClient = useQueryClient();
  // On hover: start customer and lines, then the shipment the lines name.
  const warm = () => {
    if (!prefetch) return;
    queryClient.query(customerQuery).catch(() => {});
    queryClient
      .query(linesQuery)
      .then((lines) => queryClient.query(shipmentQuery(lines.shipmentId)))
      .catch(() => {}); // a failed prefetch is ignored; the page's queries report
  };
  return <button onMouseEnter={warm} onFocus={warm} onClick={onOpen}>A-1001</button>;
}

function Page({ fixed }: { fixed: boolean }) {
  const [open, setOpen] = useState(false);
  if (open) return fixed ? <HoistedOrder /> : <NestedOrder />;
  return <OrderRow prefetch={fixed} onOpen={() => setOpen(true)} />;
}

const versions: Record<string, () => ReactNode> = {
  "before (nested, no prefetch)": () => <Page fixed={false} />,
  "after (hoisted, prefetch on hover)": () => <Page fixed={true} />,
};
for (const [name, page] of Object.entries(versions)) {
  console.log(name);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() =>
    root.render(<QueryClientProvider client={queryClient}>{page()}</QueryClientProvider>),
  ); // no <StrictMode>
  const row = container.querySelector("button")!;
  startedAt = performance.now();
  // React's onMouseEnter listens to "mouseover" events.
  await act(() => row.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })));
  await act(() => sleep(150)); // the user moves to the row and clicks
  console.log(`  ${ms()} ms: click`);
  await act(() => row.click());
  await act(() => sleep(400));
  await act(() => root.unmount());
  queryClient.clear();
}
await cleanup();
