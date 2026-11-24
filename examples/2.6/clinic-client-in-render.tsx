// file: examples/2.6/clinic-client-in-render.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, useState, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { createFakeApi } from "./fake-api.ts";

const api = createFakeApi({ latencyMs: 20 });
const created: QueryClient[] = []; // demo only: every client made, to clear at the end

function makeClient(): QueryClient {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 30_000 } }, // fresh for 30 s
  });
  created.push(client);
  return client;
}

function Orders({ label }: { label: string }) {
  const { status, fetchStatus, data } = useQuery({
    queryKey: ["tenants", "acme-us", "orders"],
    queryFn: ({ signal }) => api.getOrders("acme-us", signal),
  });
  console.log(`  ${label} rendered ${status}/${fetchStatus}`); // the debugging log
  return <p>{data?.length ?? "-"} orders</p>;
}

// Broken: a new client, so a new empty cache, on every render of App.
function BrokenApp() {
  const [open, setOpen] = useState(false);
  const queryClient = makeClient();
  return (
    <QueryClientProvider client={queryClient}>
      <button onClick={() => setOpen(true)}>details</button>
      <Orders label="table" />
      {open && <Orders label="drawer" />}
    </QueryClientProvider>
  );
}

// Fixed: one client for the app's lifetime, created at module level.
const appClient = makeClient();
function FixedApp() {
  const [open, setOpen] = useState(false);
  return (
    <QueryClientProvider client={appClient}>
      <button onClick={() => setOpen(true)}>details</button>
      <Orders label="table" />
      {open && <Orders label="drawer" />}
    </QueryClientProvider>
  );
}

for (const App of [BrokenApp, FixedApp] as ComponentType[]) {
  const before = api.calls;
  console.log(App.name);
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<App />)); // no <StrictMode>: renders are not doubled
  await act(() => sleep(60)); // the 20 ms request has finished
  await act(() => container.querySelector("button")?.click()); // App re-renders
  await act(() => sleep(60));
  console.log(`  calls: ${api.calls - before}`);
  await act(() => root.unmount());
}
for (const client of created) client.clear();
await cleanup();
