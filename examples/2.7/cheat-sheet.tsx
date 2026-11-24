// file: examples/2.7/cheat-sheet.tsx
// Test setup first: react-dom checks for a DOM once, when it is loaded.
import { cleanup, sleep, type } from "./dom.ts";
import {
  act, Activity, addTransitionType, lazy, Suspense, use, useDeferredValue, useState,
  useTransition, ViewTransition, type ComponentType, type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient, QueryClientProvider, QueryErrorResetBoundary, useSuspenseQuery,
} from "@tanstack/react-query";
import { createFakeApi } from "./fake-api.ts";
import { cached, clearCache } from "./promise-cache.ts";
import { ErrorBoundary } from "./error-boundary.tsx"; // a class: no function form exists

const api = createFakeApi({ latencyMs: 50 });
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

// lazy at module top level (never in a component). The loader stands in for
// `import("./OrderDetails.tsx")`: a chunk downloaded on first render, then cached.
const OrderDetails = lazy(() =>
  sleep(50).then((): { default: ComponentType<{ tenantId: string; id: string }> } =>
    ({ default: OrderDetailsBody })));

function OrderDetailsBody({ tenantId, id }: { tenantId: string; id: string }) {
  const { data } = useSuspenseQuery({ // suspends while pending: data always defined
    queryKey: ["tenants", tenantId, "orders", id],
    queryFn: ({ signal }) => api.getOrder(tenantId, id, signal),
  });
  return <p>{data.id}: {data.customer}, {data.quantity} item(s)</p>;
}

// use(promise): the SAME promise on every render (a cache), never one made in render;
// never inside try/catch. A rejection goes to the nearest error boundary.
function CatalogFooter({ tenantId }: { tenantId: string }) {
  const products = use(cached(`products ${tenantId}`,
    () => api.getProducts(tenantId)));
  return <p>catalog: {products.length} product(s)</p>;
}

// Error boundary outside, Suspense inside; Try again also resets TanStack's query error.
function Boundaries({ loading, children }: { loading: string; children: ReactNode }) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <ErrorBoundary onReset={reset} fallback={(_error, tryAgain) => ( // no error text
          <p>Something went wrong. <button onClick={tryAgain}>Try again</button></p>
        )}>
          <Suspense fallback={<p>{loading}</p>}>{children}</Suspense>
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}

function Results({ tenantId, text, onOpen }: {
  tenantId: string; text: string; onOpen: (id: string) => void;
}) {
  const { data } = useSuspenseQuery({ // tenant and search text both in the key
    queryKey: ["tenants", tenantId, "orders", "search", text],
    queryFn: ({ signal }) => api.searchOrders(tenantId, text, signal),
  });
  return <ul>{data.map((o) => (
    <li key={o.id}><button onClick={() => onOpen(o.id)}>{o.id}</button> {o.customer}</li>
  ))}</ul>;
}

function TenantPage({ tenantId }: { tenantId: string }) {
  const [text, setText] = useState(""); // urgent: the field shows every keystroke
  const shown = useDeferredValue(text); // results lag; old rows stay, no fallback
  const [searchOpen, setSearchOpen] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  // A transition into an already mounted boundary keeps the old content visible.
  const open = (id: string) => startTransition(() => {
    addTransitionType("open"); // before the update; picks the animation
    setOpenId(id);
  });
  return (
    <>
      <button onClick={() => setSearchOpen(!searchOpen)}>toggle search</button>
      {/* Hidden: display none, effects cleaned up, state kept. */}
      <Activity mode={searchOpen ? "visible" : "hidden"}>
        <input value={text} onChange={(e) => setText(e.target.value)} />
      </Activity>
      <section>
        {text !== shown && <i>Updating... </i>}
        <Boundaries loading="Loading orders...">
          <Results tenantId={tenantId} text={shown} onOpen={open} />
        </Boundaries>
      </section>
      <aside>
        {isPending && <i>Opening order... </i>}
        <Boundaries loading="Loading details...">
          {openId === null ? <p>No order open.</p> : (
            // No DOM node between the transition's update and ViewTransition.
            <ViewTransition enter="slide-in">
              <OrderDetails tenantId={tenantId} id={openId} />
            </ViewTransition>
          )}
        </Boundaries>
      </aside>
      <Boundaries loading="Loading catalog...">
        <CatalogFooter tenantId={tenantId} />
      </Boundaries>
    </>
  );
}

function App() {
  const [tenantId, setTenantId] = useState("acme-us");
  return (
    <>
      <button onClick={() => setTenantId("acme-jp")}>acme-jp</button>
      {/* key: a new tenant gets new boundaries and state; never the old rows. */}
      <TenantPage key={tenantId} tenantId={tenantId} />
    </>
  );
}

const container = document.createElement("div");
// The caught errors are expected; replace React's long console report with one line.
const root = createRoot(container, {
  onCaughtError: (error) => console.log(`  (caught: ${String(error)})`),
});
// One line per screen region: the field (marked when hidden), orders, details, footer.
function report(label: string) {
  const input = container.querySelector("input");
  const hidden = input?.getAttribute("style")?.includes("none") ? " (hidden)" : "";
  const text = (el: Element | null) => [...(el?.children ?? [])].map((child) =>
    child.tagName === "UL" ? [...child.children].map((li) => li.textContent).join(", ")
      : child.textContent?.trim()).join(" ");
  const calls = api.log.join(", ") || "none";
  console.log(`${label} (calls: ${calls})\n  "${input?.value}"${hidden} | ` +
    `${text(container.querySelector("section"))}` +
    ` | ${text(container.querySelector("aside"))} | ` +
    `${container.lastElementChild?.textContent}`);
  api.log.length = 0;
}
const button = (label: string) =>
  [...container.querySelectorAll("button")].find((b) => b.textContent === label)!;

await act(() => root.render(
  <QueryClientProvider client={queryClient}><App /></QueryClientProvider>,
));
report("first render");
await act(() => sleep(100));
report("after 100 ms");
await act(() => type(container.querySelector("input")!, "lin"));
report("typed lin");
await act(() => sleep(100));
report("100 ms later");
await act(() => button("A-1002").click());
report("open A-1002");
// act renders a retry when it ends, so one act per wait: the chunk, then the order.
await act(() => sleep(100));
await act(() => sleep(100));
report("200 ms later");
await act(() => button("toggle search").click());
report("search hidden");
await act(() => button("toggle search").click());
report("search shown again");
api.failNext(1); // the first request for the new tenant fails
await act(() => button("acme-jp").click());
await act(() => sleep(100));
report("acme-jp, first request fails");
await act(() => button("Try again").click());
await act(() => sleep(100));
report("Try again");

await act(() => root.unmount());
queryClient.clear();
clearCache();
await cleanup();
