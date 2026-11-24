// file: examples/2.7/root-boundary-only.tsx
import { cleanup } from "./dom.ts";
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { ErrorBoundary } from "./error-boundary.tsx";

function SearchBox() {
  return <input />;
}
function OrderList() {
  return <ul><li>A-1001</li><li>A-1002</li></ul>;
}
function OrderDrawer(): ReactNode {
  throw new Error("503 Service Unavailable");
}
const pageFailed = () => <p>Page failed. Reload.</p>;
const regionFailed = () => <p>Details unavailable.</p>;

// Broken: only a last-resort boundary at the root.
const rootOnly = (
  <ErrorBoundary fallback={pageFailed}>
    <SearchBox />
    <OrderList />
    <OrderDrawer />
  </ErrorBoundary>
);

// Fixed: the independent region has its own boundary; the root one stays as a backstop.
const perRegion = (
  <ErrorBoundary fallback={pageFailed}>
    <SearchBox />
    <OrderList />
    <ErrorBoundary fallback={regionFailed}>
      <OrderDrawer />
    </ErrorBoundary>
  </ErrorBoundary>
);

const layouts = [["root only", rootOnly], ["per region", perRegion]] as const;
for (const [label, page] of layouts) {
  const container = document.createElement("div");
  const root = createRoot(container); // default error reporting: React's console.error
  await act(() => root.render(page));
  console.log(`${label}: ${container.innerHTML}`);
  await act(() => root.unmount());
}
await cleanup();
