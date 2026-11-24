// file: examples/2.7/lazy-basic.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, lazy, Suspense, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { ErrorBoundary } from "./error-boundary.tsx";

function OrderDetails() {
  return <p>details of A-1001</p>;
}

let loads = 0;
// Stands in for `import("./OrderDetails.tsx")`: after a delay (the chunk download) it
// resolves to a module-shaped object whose `default` export is the component.
function loadDetails(fail: boolean): Promise<{ default: ComponentType }> {
  loads += 1;
  return sleep(50).then(() => {
    if (fail) throw new Error("chunk download failed");
    return { default: OrderDetails };
  });
}

const Details = lazy(() => loadDetails(false)); // module top level
let attempt = 0;
const Flaky = lazy(() => loadDetails(attempt++ === 0)); // what-if a: first load fails

const container = document.createElement("div");
// The boundary's error is expected; replace React's long console report with a line.
const root = createRoot(container, {
  onCaughtError: (error) => console.log(`  (caught: ${String(error)})`),
});
const snap = (label: string) =>
  console.log(`  ${label}: ${container.textContent} (loads: ${loads})`);
const show = (Component: ComponentType) =>
  act(() => root.render(
    <ErrorBoundary fallback={(_e, reset) => <button onClick={reset}>Try again</button>}>
      <Suspense fallback={<p>loading code</p>}>
        <Component />
      </Suspense>
    </ErrorBoundary>,
  ));

console.log("lazy component:");
await show(Details);
snap("first render");
await act(() => sleep(100));
snap("100 ms");
await act(() => root.render(null)); // unmount the details...
await show(Details); // ...and show them again
snap("shown again");

console.log("loader rejects once:");
loads = 0;
await show(Flaky);
await act(() => sleep(100));
snap("100 ms");
await act(() => container.querySelector("button")?.click());
await act(() => sleep(100));
snap("Try again");
const FlakyRetry = lazy(() => loadDetails(attempt++ === 0)); // a new lazy component
await act(() => root.render(null));
await show(FlakyRetry);
await act(() => sleep(100));
snap("new lazy");

await act(() => root.unmount());
await cleanup();
