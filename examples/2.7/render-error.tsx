// file: examples/2.7/render-error.tsx
import { cleanup, sleep } from "./dom.ts";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { ErrorBoundary } from "./error-boundary.tsx";

// No act(): act rethrows an uncaught render error into this script. Without it, React
// handles the error as it would in a browser.
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false });

function OrderDrawer(): ReactNode {
  throw new Error("503 Service Unavailable"); // as if the detail response failed
}

async function show(label: string, page: ReactNode) {
  const container = document.createElement("div");
  // React 19 root options: one place to log every render error (replacing the
  // default console output, so this run prints one short line per error).
  const root = createRoot(container, {
    onUncaughtError: (error) => console.log(`  uncaught: ${String(error)}`),
    onCaughtError: (error) => console.log(`  caught: ${String(error)}`),
  });
  console.log(label);
  root.render(page);
  await sleep(10); // React renders on its own schedule
  console.log(`  screen: "${container.innerHTML}"`);
  root.unmount();
  await sleep(10);
}

await show("no boundary", (
  <main>
    <h1>Orders</h1>
    <OrderDrawer />
  </main>
));
await show("boundary", (
  <main>
    <h1>Orders</h1>
    <ErrorBoundary fallback={() => <p>Details unavailable.</p>}>
      <OrderDrawer />
    </ErrorBoundary>
  </main>
));
await cleanup();
